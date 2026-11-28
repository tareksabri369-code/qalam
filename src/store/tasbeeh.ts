import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from '@/lib/storage';

export const TASBEEH_PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الْحَمْدُ لِلَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
  'أَسْتَغْفِرُ اللَّهَ',
  'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
  'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
];

export const TASBEEH_TARGETS = [33, 100, 1000, 0] as const; // 0 = open count

/** The free electronic "sebha" (counter) screen. */
interface TasbeehState {
  phrase: number;
  target: number;
  count: number;
  rounds: number;
  lifetime: number;
  tap: () => { count: number; roundDone: boolean };
  reset: () => void;
  setPhrase: (i: number) => void;
  setTarget: (t: number) => void;
}

export const useTasbeeh = create<TasbeehState>()(
  persist(
    (set, get) => ({
      phrase: 0,
      target: 33,
      count: 0,
      rounds: 0,
      lifetime: 0,
      tap: () => {
        const { count, target, rounds, lifetime } = get();
        const next = count + 1;
        const roundDone = target > 0 && next >= target;
        set({
          count: roundDone ? 0 : next,
          rounds: roundDone ? rounds + 1 : rounds,
          lifetime: lifetime + 1,
        });
        return { count: roundDone ? target : next, roundDone };
      },
      reset: () => set({ count: 0, rounds: 0 }),
      setPhrase: (i) => set({ phrase: i, count: 0, rounds: 0 }),
      setTarget: (t) => set({ target: t, count: 0, rounds: 0 }),
    }),
    { name: 'tasbeeh-v1', storage: zustandStorage },
  ),
);
