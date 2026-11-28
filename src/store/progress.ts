import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from '@/lib/storage';
import { todayKey } from '@/lib/date';

/**
 * Daily azkar progress: how many times each zikr was counted today.
 * The counts reset automatically when the local date changes.
 */
interface ProgressState {
  day: string;
  counts: Record<string, number>;
  /** Days on which the morning/evening azkar were fully completed (for a small streak) */
  completedDays: Record<string, string[]>;
  ensureToday: () => void;
  increment: (id: string, target: number) => number;
  setCount: (id: string, value: number) => void;
  resetMany: (ids: string[]) => void;
  markCategoryDone: (categoryId: string) => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      day: todayKey(),
      counts: {},
      completedDays: {},
      ensureToday: () => {
        const today = todayKey();
        if (get().day !== today) set({ day: today, counts: {} });
      },
      increment: (id, target) => {
        get().ensureToday();
        const current = get().counts[id] ?? 0;
        const next = Math.min(current + 1, target);
        set((s) => ({ counts: { ...s.counts, [id]: next } }));
        return next;
      },
      setCount: (id, value) => set((s) => ({ counts: { ...s.counts, [id]: Math.max(0, value) } })),
      resetMany: (ids) =>
        set((s) => {
          const counts = { ...s.counts };
          ids.forEach((id) => delete counts[id]);
          return { counts };
        }),
      markCategoryDone: (categoryId) =>
        set((s) => {
          const day = todayKey();
          const days = new Set(s.completedDays[categoryId] ?? []);
          days.add(day);
          // keep the last 60 days only
          const trimmed = [...days].sort().slice(-60);
          return { completedDays: { ...s.completedDays, [categoryId]: trimmed } };
        }),
    }),
    { name: 'progress-v1', storage: zustandStorage },
  ),
);

/** Consecutive days (ending today or yesterday) on which a category was completed. */
export function streakOf(days: string[] = []): number {
  const set = new Set(days);
  let streak = 0;
  const d = new Date();
  if (!set.has(todayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(todayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
