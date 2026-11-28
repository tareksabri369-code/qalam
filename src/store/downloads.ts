import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from '@/lib/storage';
import type { EditionId } from '@/lib/audio/editions';

/**
 * Bookkeeping for offline recitations. The audio files themselves live in the
 * file system (native) or Cache Storage (web); this store only remembers which
 * surahs are complete so the UI can show badges without scanning the disk.
 */
interface DownloadsState {
  done: Record<EditionId, number[]>;
  /** Transient progress per "edition:surah" (0..1); not persisted */
  progress: Record<string, number>;
  markDone: (edition: EditionId, surah: number) => void;
  unmark: (edition: EditionId, surah: number) => void;
  setProgress: (key: string, value: number | null) => void;
}

export const useDownloads = create<DownloadsState>()(
  persist(
    (set) => ({
      done: { minshawi_teacher: [], minshawi_murattal: [] },
      progress: {},
      markDone: (edition, surah) =>
        set((s) => ({
          done: { ...s.done, [edition]: [...new Set([...(s.done[edition] ?? []), surah])].sort((a, b) => a - b) },
        })),
      unmark: (edition, surah) =>
        set((s) => ({ done: { ...s.done, [edition]: (s.done[edition] ?? []).filter((n) => n !== surah) } })),
      setProgress: (key, value) =>
        set((s) => {
          const progress = { ...s.progress };
          if (value === null) delete progress[key];
          else progress[key] = value;
          return { progress };
        }),
    }),
    {
      name: 'downloads-v1',
      storage: zustandStorage,
      partialize: (s) => ({ done: s.done }),
    },
  ),
);
