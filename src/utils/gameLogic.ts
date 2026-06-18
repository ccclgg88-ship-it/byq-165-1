import type {
  Minutes,
  PlacedTask,
  TaskBlock,
  Constraint,
  ValidationResult,
  LevelConfig,
  TaskPlacementInfo,
} from '@/types';

let _segIdCounter = 0;
export function generateSegmentId(taskId: string): string {
  _segIdCounter += 1;
  return `${taskId}-seg-${Date.now()}-${_segIdCounter}`;
}

export function formatMinutes(min: Minutes): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(min: Minutes): string {
  if (min < 60) return `${min}分钟`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (m === 0) return `${h}小时`;
  return `${h}h${m}m`;
}

export function snapToGrid(min: Minutes, gridSize: Minutes): Minutes {
  return Math.round(min / gridSize) * gridSize;
}

export function clampToDay(min: Minutes): Minutes {
  return Math.max(0, Math.min(24 * 60, min));
}

export function isOverlap(
  aStart: Minutes,
  aEnd: Minutes,
  bStart: Minutes,
  bEnd: Minutes
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function findOverlaps(placed: PlacedTask[]): Array<{ taskA: string; taskB: string }> {
  const result: Array<{ taskA: string; taskB: string }> = [];
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i];
      const b = placed[j];
      if (isOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) {
        result.push({ taskA: a.taskId, taskB: b.taskId });
      }
    }
  }
  return result;
}

export function findConstraintViolations(
  placedTasks: PlacedTask[],
  constraints: Constraint[],
  tasks: TaskBlock[]
): string[] {
  const violations: string[] = [];

  for (const placed of placedTasks) {
    const task = tasks.find((t) => t.id === placed.taskId);
    if (!task) continue;

    for (const c of constraints) {
      if (c.type === 'sleep' || c.type === 'forbidden' || c.type === 'fixed-event') {
        if (isOverlap(placed.startTime, placed.endTime, c.startTime, c.endTime)) {
          violations.push(`${placed.taskId}:${c.id}`);
        }
      }
      if (c.type === 'meal-window') {
        if (task.category === 'meal') {
          if (placed.startTime < c.startTime || placed.endTime > c.endTime) {
            violations.push(`${placed.taskId}:${c.id}`);
          }
        }
      }
    }
  }

  return violations;
}

export function validatePlacement(
  newTask: PlacedTask,
  existingTasks: PlacedTask[],
  constraints: Constraint[],
  tasks: TaskBlock[]
): { valid: boolean; reason?: string } {
  const task = tasks.find((t) => t.id === newTask.taskId);
  if (!task) return { valid: false, reason: '任务不存在' };

  if (newTask.startTime < 0 || newTask.endTime > 24 * 60) {
    return { valid: false, reason: '超出一天范围' };
  }

  for (const existing of existingTasks) {
    if (existing.taskId === newTask.taskId) continue;
    if (isOverlap(newTask.startTime, newTask.endTime, existing.startTime, existing.endTime)) {
      return { valid: false, reason: '与其他任务重叠' };
    }
  }

  for (const c of constraints) {
    if (c.type === 'sleep' || c.type === 'forbidden' || c.type === 'fixed-event') {
      if (isOverlap(newTask.startTime, newTask.endTime, c.startTime, c.endTime)) {
        return { valid: false, reason: `违反约束：${c.label}` };
      }
    }
    if (c.type === 'meal-window' && task.category === 'meal') {
      if (newTask.startTime < c.startTime || newTask.endTime > c.endTime) {
        return { valid: false, reason: `用餐必须在${c.label}内` };
      }
    }
  }

  return { valid: true };
}

export function validateAll(
  level: LevelConfig,
  placedTasks: PlacedTask[]
): ValidationResult {
  const overlaps: Array<{ taskA: string; taskB: string }> = [];
  const constraintViolations: string[] = [];
  const durationMismatches: string[] = [];
  const selfOverlaps: string[] = [];

  for (let i = 0; i < placedTasks.length; i++) {
    for (let j = i + 1; j < placedTasks.length; j++) {
      const a = placedTasks[i];
      const b = placedTasks[j];
      if (
        isOverlap(a.startTime, a.endTime, b.startTime, b.endTime)
      ) {
        if (a.taskId !== b.taskId) {
          overlaps.push({ taskA: a.taskId, taskB: b.taskId });
        } else {
          selfOverlaps.push(`${a.taskId}:${a.segmentId}vs${b.segmentId}`);
        }
      }
    }
  }

  for (const placed of placedTasks) {
    const task = level.tasks.find((t) => t.id === placed.taskId);
    if (!task) continue;

    for (const c of level.constraints) {
      if (
        c.type === 'sleep' ||
        c.type === 'forbidden' ||
        c.type === 'fixed-event'
      ) {
        if (
          isOverlap(placed.startTime, placed.endTime, c.startTime, c.endTime)
        ) {
          const key = `${placed.taskId}:${c.id}`;
          if (!constraintViolations.includes(key)) {
            constraintViolations.push(key);
          }
        }
      }
      if (c.type === 'meal-window' && task.category === 'meal') {
        if (placed.startTime < c.startTime || placed.endTime > c.endTime) {
          const key = `${placed.taskId}:${c.id}`;
          if (!constraintViolations.includes(key)) {
            constraintViolations.push(key);
          }
        }
      }
    }
  }

  const unplacedTasks: string[] = [];
  for (const task of level.tasks) {
    const info = getTaskPlacementInfo(placedTasks, task);
    if (!info.isFullyPlaced) {
      unplacedTasks.push(task.id);
    }
    if (
      info.totalPlacedDuration > task.duration ||
      info.totalPlacedDuration < 0
    ) {
      durationMismatches.push(task.id);
    }
    const selfOl = findSelfOverlaps(placedTasks, task.id);
    if (selfOl.length > 0 && !selfOverlaps.includes(task.id)) {
      selfOverlaps.push(task.id);
    }
  }

  const valid =
    overlaps.length === 0 &&
    constraintViolations.length === 0 &&
    unplacedTasks.length === 0 &&
    durationMismatches.length === 0 &&
    selfOverlaps.length === 0;

  return {
    valid,
    overlaps,
    constraintViolations,
    unplacedTasks,
    durationMismatches,
    selfOverlaps,
  } as ValidationResult & {
    durationMismatches: string[];
    selfOverlaps: string[];
  };
}

export function calculateUtilization(placedTasks: PlacedTask[]): number {
  const totalMinutes = placedTasks.reduce((sum, p) => sum + (p.endTime - p.startTime), 0);
  const dayMinutes = 24 * 60;
  const sleepAdjusted = dayMinutes;
  return Math.round((totalMinutes / sleepAdjusted) * 1000) / 10;
}

export function calculateStars(
  utilization: number,
  targetUtilization: number,
  valid: boolean
): 0 | 1 | 2 | 3 {
  if (!valid) return 0;
  if (utilization >= targetUtilization) return 3;
  if (utilization >= targetUtilization - 10) return 2;
  return 1;
}

export function findEmptySlots(
  constraints: Constraint[],
  existing: PlacedTask[],
  gridSize: Minutes
): Array<{ start: Minutes; end: Minutes }> {
  const occupied: Array<{ start: Minutes; end: Minutes }> = [];

  for (const c of constraints) {
    if (c.type === 'sleep' || c.type === 'forbidden' || c.type === 'fixed-event') {
      occupied.push({ start: c.startTime, end: c.endTime });
    }
  }
  for (const p of existing) {
    occupied.push({ start: p.startTime, end: p.endTime });
  }

  occupied.sort((a, b) => a.start - b.start);

  const slots: Array<{ start: Minutes; end: Minutes }> = [];
  let cursor = 0;

  for (const block of occupied) {
    if (block.start > cursor) {
      slots.push({ start: snapToGrid(cursor, gridSize), end: snapToGrid(block.start, gridSize) });
    }
    cursor = Math.max(cursor, block.end);
  }
  if (cursor < 24 * 60) {
    slots.push({ start: snapToGrid(cursor, gridSize), end: 24 * 60 });
  }

  return slots.filter((s) => s.end - s.start >= gridSize);
}

export function getTaskSegments(
  placedTasks: PlacedTask[],
  taskId: string
): PlacedTask[] {
  return placedTasks
    .filter((p) => p.taskId === taskId)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getTaskTotalPlacedDuration(
  placedTasks: PlacedTask[],
  taskId: string
): Minutes {
  return getTaskSegments(placedTasks, taskId).reduce(
    (sum, s) => sum + (s.endTime - s.startTime),
    0
  );
}

export function getTaskRemainingDuration(
  placedTasks: PlacedTask[],
  task: TaskBlock
): Minutes {
  if (!task.splittable) {
    const placed = getTaskSegments(placedTasks, task.id);
    return placed.length > 0 ? 0 : task.duration;
  }
  const total = getTaskTotalPlacedDuration(placedTasks, task.id);
  return Math.max(0, task.duration - total);
}

export function getTaskPlacementInfo(
  placedTasks: PlacedTask[],
  task: TaskBlock
): TaskPlacementInfo {
  const segments = getTaskSegments(placedTasks, task.id);
  const totalPlaced = segments.reduce(
    (sum, s) => sum + (s.endTime - s.startTime),
    0
  );
  return {
    taskId: task.id,
    segments,
    totalPlacedDuration: totalPlaced,
    remainingDuration: Math.max(0, task.duration - totalPlaced),
    isFullyPlaced: totalPlaced >= task.duration,
    segmentCount: segments.length,
  };
}

export function groupSegmentsByTask(
  placedTasks: PlacedTask[]
): Record<string, PlacedTask[]> {
  const groups: Record<string, PlacedTask[]> = {};
  for (const p of placedTasks) {
    if (!groups[p.taskId]) groups[p.taskId] = [];
    groups[p.taskId].push(p);
  }
  for (const taskId of Object.keys(groups)) {
    groups[taskId].sort((a, b) => a.startTime - b.startTime);
  }
  return groups;
}

export function canAddSegment(
  placedTasks: PlacedTask[],
  task: TaskBlock
): boolean {
  if (!task.splittable) {
    return getTaskSegments(placedTasks, task.id).length === 0;
  }
  const remaining = getTaskRemainingDuration(placedTasks, task);
  const minSize = task.minSplit || task.duration;
  return remaining >= minSize;
}

export function createNewSegment(
  task: TaskBlock,
  startTime: Minutes,
  duration: Minutes
): PlacedTask {
  return {
    taskId: task.id,
    segmentId: generateSegmentId(task.id),
    startTime,
    endTime: startTime + duration,
  };
}

export function splitSegment(
  segment: PlacedTask,
  splitAt: Minutes,
  task: TaskBlock
): [PlacedTask, PlacedTask] | null {
  const minSize = task.minSplit || task.duration;
  const leftDuration = splitAt - segment.startTime;
  const rightDuration = segment.endTime - splitAt;
  if (leftDuration < minSize || rightDuration < minSize) return null;
  if (leftDuration <= 0 || rightDuration <= 0) return null;
  return [
    { ...segment, endTime: splitAt, segmentId: generateSegmentId(segment.taskId) },
    { ...segment, startTime: splitAt, segmentId: generateSegmentId(segment.taskId) },
  ];
}

export function mergeSegments(
  segA: PlacedTask,
  segB: PlacedTask,
  task: TaskBlock
): PlacedTask | null {
  if (segA.taskId !== segB.taskId) return null;
  const sorted = [segA, segB].sort((a, b) => a.startTime - b.startTime);
  const [first, second] = sorted;
  if (first.endTime !== second.startTime) return null;
  return {
    taskId: first.taskId,
    segmentId: generateSegmentId(first.taskId),
    startTime: first.startTime,
    endTime: second.endTime,
  };
}

export function canMergeAdjacentSegments(
  segments: PlacedTask[],
  task: TaskBlock
): boolean {
  const sorted = [...segments].sort((a, b) => a.startTime - b.startTime);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].endTime === sorted[i + 1].startTime) {
      const mergedDuration = sorted[i + 1].endTime - sorted[i].startTime;
      if (mergedDuration <= task.duration) return true;
    }
  }
  return false;
}

export function findSelfOverlaps(
  placedTasks: PlacedTask[],
  taskId: string
): Array<{ segA: string; segB: string }> {
  const segments = getTaskSegments(placedTasks, taskId);
  const result: Array<{ segA: string; segB: string }> = [];
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      if (
        isOverlap(
          segments[i].startTime,
          segments[i].endTime,
          segments[j].startTime,
          segments[j].endTime
        )
      ) {
        result.push({ segA: segments[i].segmentId, segB: segments[j].segmentId });
      }
    }
  }
  return result;
}

export function validateSegmentPlacement(
  segment: PlacedTask,
  allPlaced: PlacedTask[],
  constraints: Constraint[],
  tasks: TaskBlock[]
): { valid: boolean; reason?: string } {
  const task = tasks.find((t) => t.id === segment.taskId);
  if (!task) return { valid: false, reason: '任务不存在' };

  if (segment.startTime < 0 || segment.endTime > 24 * 60) {
    return { valid: false, reason: '超出一天范围' };
  }

  const minSize = task.minSplit || task.duration;
  const segDuration = segment.endTime - segment.startTime;
  if (task.splittable && segDuration < minSize) {
    return { valid: false, reason: `段时长小于最小拆分单位${minSize}分钟` };
  }

  const others = allPlaced.filter((p) => p.segmentId !== segment.segmentId);

  for (const other of others) {
    if (
      isOverlap(
        segment.startTime,
        segment.endTime,
        other.startTime,
        other.endTime
      )
    ) {
      return { valid: false, reason: '与其他任务段重叠' };
    }
  }

  for (const c of constraints) {
    if (c.type === 'sleep' || c.type === 'forbidden' || c.type === 'fixed-event') {
      if (
        isOverlap(segment.startTime, segment.endTime, c.startTime, c.endTime)
      ) {
        return { valid: false, reason: `违反约束：${c.label}` };
      }
    }
    if (c.type === 'meal-window' && task.category === 'meal') {
      if (segment.startTime < c.startTime || segment.endTime > c.endTime) {
        return { valid: false, reason: `用餐必须在${c.label}内` };
      }
    }
  }

  return { valid: true };
}
