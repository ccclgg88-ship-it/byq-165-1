import type {
  Minutes,
  PlacedTask,
  TaskBlock,
  Constraint,
  ValidationResult,
  LevelConfig,
  TOTAL_MINUTES_IN_DAY,
} from '@/types';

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
  const overlaps = findOverlaps(placedTasks);
  const constraintViolations = findConstraintViolations(
    placedTasks,
    level.constraints,
    level.tasks
  );

  const placedIds = new Set(placedTasks.map((p) => p.taskId));
  const unplacedTasks = level.tasks.filter((t) => !placedIds.has(t.id)).map((t) => t.id);

  const valid = overlaps.length === 0 && constraintViolations.length === 0 && unplacedTasks.length === 0;

  return { valid, overlaps, constraintViolations, unplacedTasks };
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
