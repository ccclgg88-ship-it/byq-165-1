export type Minutes = number;

export type TaskCategory =
  | 'meeting'
  | 'deep-work'
  | 'commute'
  | 'meal'
  | 'exercise'
  | 'rest'
  | 'focus'
  | 'personal';

export interface TaskBlock {
  id: string;
  name: string;
  duration: Minutes;
  category: TaskCategory;
  gradient: string;
  icon: string;
  splittable: boolean;
  minSplit?: Minutes;
}

export interface PlacedTask {
  taskId: string;
  segmentId: string;
  startTime: Minutes;
  endTime: Minutes;
}

export type ConstraintType = 'fixed-event' | 'sleep' | 'forbidden' | 'meal-window';

export interface Constraint {
  id: string;
  type: ConstraintType;
  startTime: Minutes;
  endTime: Minutes;
  label: string;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface LevelConfig {
  id: number;
  name: string;
  difficulty: Difficulty;
  description: string;
  gridSize: Minutes;
  tasks: TaskBlock[];
  constraints: Constraint[];
  targetUtilization: number;
}

export interface LevelProgress {
  levelId: number;
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestUtilization: number;
  bestPlacement: PlacedTask[];
  completedAt?: string;
}

export interface GameStore {
  progress: Record<number, LevelProgress>;
  totalStars: number;
  lastPlayedLevel: number | null;
  loadProgress: () => void;
  saveProgress: () => void;
  resetProgress: () => void;
  completeLevel: (
    levelId: number,
    stars: 0 | 1 | 2 | 3,
    utilization: number,
    placement: PlacedTask[]
  ) => void;
  getLevelProgress: (levelId: number) => LevelProgress | undefined;
  isLevelUnlocked: (levelId: number) => boolean;
}

export interface ValidationResult {
  valid: boolean;
  overlaps: Array<{ taskA: string; taskB: string }>;
  constraintViolations: string[];
  unplacedTasks: string[];
  durationMismatches: string[];
  selfOverlaps: string[];
}

export interface DropPreview {
  taskId: string;
  segmentId?: string;
  startTime: Minutes;
  endTime: Minutes;
  isValid: boolean;
}

export interface TaskPlacementInfo {
  taskId: string;
  segments: PlacedTask[];
  totalPlacedDuration: Minutes;
  remainingDuration: Minutes;
  isFullyPlaced: boolean;
  segmentCount: number;
}

export type SplitDragSource = 'panel' | 'timeline';

export const TOTAL_MINUTES_IN_DAY = 24 * 60;

export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  'meeting': '会议',
  'deep-work': '深度工作',
  'commute': '通勤',
  'meal': '用餐',
  'exercise': '运动',
  'rest': '休息',
  'focus': '专注',
  'personal': '个人事务',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  hard: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
};
