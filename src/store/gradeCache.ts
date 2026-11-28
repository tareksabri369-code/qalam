import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from '@/lib/storage';
import type { DorarResult } from '@/lib/dorar';

/**
 * Results of live Dorar lookups, cached per hadith key so they stay available
 * offline and we don't hit the API every time a screen opens.
 */
interface GradeCacheState {
  entries: Record<string, { at: string; query: string; results: DorarResult[] }>;
  save: (key: string, query: string, results: DorarResult[]) => void;
  clear: () => void;
}

export const useGradeCache = create<GradeCacheState>()(
  persist(
    (set) => ({
      entries: {},
      save: (key, query, results) =>
        set((s) => ({ entries: { ...s.entries, [key]: { at: new Date().toISOString(), query, results } } })),
      clear: () => set({ entries: {} }),
    }),
    { name: 'grade-cache-v1', storage: zustandStorage },
  ),
);
