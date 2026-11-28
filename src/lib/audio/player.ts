/**
 * Global player state (Zustand). The actual expo-audio player lives in <AudioProvider/>,
 * which registers itself here so any screen can call play/pause/next without prop drilling.
 */
import { create } from 'zustand';
import type { AudioPlayer } from 'expo-audio';
import { expandRefs, needsBasmala, surahMeta } from '../quran';
import type { QuranRef } from '../types';

export interface QueueItem {
  s: number;
  a: number;
  /** Play the basmala (file 001001) before the first ayah of this surah */
  basmala?: boolean;
}

export type RepeatMode = 'off' | 'one' | 'all';

interface PlayerState {
  queue: QueueItem[];
  index: number;
  title: string;
  active: boolean;
  repeat: RepeatMode;
  /** Bumped to force reloading the same index (e.g. repeat-all on a single item) */
  nonce: number;
  // mirrored live status
  playing: boolean;
  buffering: boolean;
  position: number;
  duration: number;
  speaker?: 'teacher' | 'student';
  error?: string;
  /** Registered by AudioProvider */
  _player?: AudioPlayer;

  playQueue: (queue: QueueItem[], title: string, startIndex?: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
  setRepeat: (r: RepeatMode) => void;
  onFinished: () => void;
}

export const usePlayer = create<PlayerState>()((set, get) => ({
  queue: [],
  index: 0,
  title: '',
  active: false,
  repeat: 'off',
  nonce: 0,
  playing: false,
  buffering: false,
  position: 0,
  duration: 0,

  playQueue: (queue, title, startIndex = 0) =>
    set((s) => ({ queue, title, index: startIndex, active: true, error: undefined, nonce: s.nonce + 1 })),

  toggle: () => {
    const { _player, playing, active, queue, index, position, duration } = get();
    if (!_player || !active) return;
    if (playing) return _player.pause();
    const ended = index === queue.length - 1 && duration > 0 && position >= duration - 0.25;
    if (ended) set((s) => ({ index: 0, nonce: s.nonce + 1 }));
    else _player.play();
  },

  next: () => {
    const { index, queue } = get();
    if (index < queue.length - 1) set({ index: index + 1 });
  },

  prev: () => {
    const { index, position, _player } = get();
    if (position > 3 || index === 0) _player?.seekTo(0);
    else set({ index: index - 1 });
  },

  stop: () => {
    const p = get()._player;
    p?.pause();
    try {
      p?.clearLockScreenControls();
    } catch {
      // not available on every platform
    }
    set({ active: false, queue: [], index: 0, playing: false, speaker: undefined });
  },

  setRepeat: (repeat) => set({ repeat }),

  onFinished: () => {
    const { repeat, index, queue, _player } = get();
    if (repeat === 'one') {
      _player?.seekTo(0).then(() => _player?.play());
    } else if (index < queue.length - 1) {
      set({ index: index + 1 });
    } else if (repeat === 'all') {
      set((s) => ({ index: 0, nonce: s.nonce + 1 }));
    } else {
      set({ playing: false });
    }
  },
}));

/** Build a queue from Quran refs, inserting the basmala before surahs that start at ayah 1. */
export function queueFromRefs(refs: QuranRef[]): QueueItem[] {
  const out: QueueItem[] = [];
  for (const { s, a } of expandRefs(refs)) {
    if (a === 1 && needsBasmala(s)) out.push({ s, a: 1, basmala: true });
    out.push({ s, a });
  }
  return out;
}

export function queueForSurah(surah: number, fromAyah = 1): QueueItem[] {
  return queueFromRefs([{ s: surah, from: fromAyah, to: surahMeta(surah).ayahs }]);
}

export const itemKey = (q?: QueueItem) => (q ? `${q.s}:${q.a}${q.basmala ? ':b' : ''}` : '');
