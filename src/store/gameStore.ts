import { create } from 'zustand';
import type { GameStore, LevelProgress, PlacedTask } from '@/types';
import { LEVELS } from '@/data/levels';

const STORAGE_KEY = 'schedule-puzzle-progress';

interface StoredData {
  levels: Record<number, LevelProgress>;
  totalStars: number;
  lastPlayedLevel: number | null;
}

const defaultProgress = (): StoredData => {
  const levels: Record<number, LevelProgress> = {};
  for (const l of LEVELS) {
    levels[l.id] = {
      levelId: l.id,
      completed: false,
      stars: 0,
      bestUtilization: 0,
      bestPlacement: [],
    };
  }
  return { levels, totalStars: 0, lastPlayedLevel: null };
};

export const useGameStore = create<GameStore>((set, get) => ({
  progress: defaultProgress().levels,
  totalStars: 0,
  lastPlayedLevel: null,

  loadProgress: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data: StoredData = JSON.parse(raw);
        const merged = defaultProgress();
        for (const [idStr, p] of Object.entries(data.levels || {})) {
          const id = Number(idStr);
          if (merged.levels[id]) {
            merged.levels[id] = { ...merged.levels[id], ...p };
          }
        }
        merged.totalStars = Object.values(merged.levels).reduce((sum, p) => sum + p.stars, 0);
        merged.lastPlayedLevel = data.lastPlayedLevel || null;
        set({
          progress: merged.levels,
          totalStars: merged.totalStars,
          lastPlayedLevel: merged.lastPlayedLevel,
        });
      }
    } catch (e) {
      console.error('Failed to load progress', e);
    }
  },

  saveProgress: () => {
    try {
      const state = get();
      const data: StoredData = {
        levels: state.progress,
        totalStars: state.totalStars,
        lastPlayedLevel: state.lastPlayedLevel,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save progress', e);
    }
  },

  resetProgress: () => {
    const fresh = defaultProgress();
    set({
      progress: fresh.levels,
      totalStars: 0,
      lastPlayedLevel: null,
    });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
  },

  completeLevel: (
    levelId: number,
    stars: 0 | 1 | 2 | 3,
    utilization: number,
    placement: PlacedTask[]
  ) => {
    set((state) => {
      const current = state.progress[levelId];
      if (!current) return state;

      const isBetter = utilization > current.bestUtilization;
      const newStars = Math.max(current.stars, stars) as 0 | 1 | 2 | 3;
      const newProgress: Record<number, LevelProgress> = {
        ...state.progress,
        [levelId]: {
          ...current,
          completed: true,
          stars: newStars,
          bestUtilization: isBetter ? utilization : current.bestUtilization,
          bestPlacement: isBetter ? placement : current.bestPlacement,
          completedAt: isBetter || !current.completedAt ? new Date().toISOString() : current.completedAt,
        },
      };
      const totalStars = Object.values(newProgress).reduce((sum, p) => sum + p.stars, 0);
      return {
        progress: newProgress,
        totalStars,
        lastPlayedLevel: levelId,
      };
    });
    get().saveProgress();
  },

  getLevelProgress: (levelId: number) => {
    return get().progress[levelId];
  },

  isLevelUnlocked: (levelId: number) => {
    if (levelId === 1) return true;
    const prev = get().progress[levelId - 1];
    return prev ? prev.completed : false;
  },
}));
