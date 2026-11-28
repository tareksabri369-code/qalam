/**
 * Wires expo-audio (the replacement of the removed expo-av) to the global player store.
 *
 *  1. Creates ONE AudioPlayer for the whole app (useAudioPlayer).
 *  2. Whenever the queue index changes it resolves the ayah's URI — a local file when the
 *     surah was downloaded, otherwise the remote MP3 — then replace() + play().
 *  3. Advances on didJustFinish, honours repeat modes.
 *  4. For the Teacher edition it loads the speaker timings to show "الشيخ/الأطفال"
 *     and can skip the children's repetition.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useSettings } from '@/store/settings';
import { EDITIONS } from './editions';
import { resolveAudioUri } from './offline';
import { getTimings, segmentAt, type Segment } from './timings';
import { itemKey, usePlayer, type QueueItem } from './player';
import { surahMeta } from '../quran';

/** Identifies the MP3 actually being played (the basmala item plays Al-Fatiha 1:1). */
const audioKey = (edition: string, item: QueueItem) => (item.basmala ? `${edition}:1:1` : `${edition}:${item.s}:${item.a}`);

export function AudioProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const active = usePlayer((s) => s.active);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const nonce = usePlayer((s) => s.nonce);
  const edition = useSettings((s) => s.edition);
  const skipChildren = useSettings((s) => s.skipChildren);

  // Timings are stored with the key of the audio file they belong to, so a previous ayah's
  // segments are never applied to the next one (no need to reset state inside an effect).
  const [timing, setTiming] = useState<{ key: string; segments?: Segment[] } | null>(null);
  const skippedFor = useRef('');
  const currentItem = active ? queue[index] : undefined;
  const segments = currentItem && timing?.key === audioKey(edition, currentItem) ? timing.segments : undefined;

  // One-time setup: background playback + register the player in the store.
  useEffect(() => {
    usePlayer.setState({ _player: player });
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(
      () => {},
    );
  }, [player]);

  // Load and play the current queue item.
  useEffect(() => {
    const item = queue[index];
    if (!active || !item) return;
    let cancelled = false;
    // The basmala before a surah is recited from Al-Fatiha's first ayah file (001001).
    const [s, a] = item.basmala ? [1, 1] : [item.s, item.a];
    skippedFor.current = '';

    (async () => {
      const uri = await resolveAudioUri(edition, s, a);
      if (cancelled) return;
      player.replace({ uri });
      player.play();
      try {
        player.setActiveForLockScreen(true, {
          title: `${usePlayer.getState().title} — ${surahMeta(item.s).name}${item.basmala ? '' : ` ${item.a}`}`,
          artist: 'محمد صديق المنشاوي',
          albumTitle: EDITIONS[edition].short,
        });
      } catch {
        // lock-screen controls are not available on every platform (e.g. web)
      }
      if (EDITIONS[edition].hasTimings) {
        const t = await getTimings(s);
        if (!cancelled) setTiming({ key: audioKey(edition, item), segments: t?.[a] });
      }
    })().catch((err) => usePlayer.setState({ error: String(err?.message ?? err) }));

    return () => {
      cancelled = true;
    };
  }, [active, queue, index, nonce, edition, player]);

  // Mirror live status into the store (drives the mini player UI).
  useEffect(() => {
    usePlayer.setState({
      playing: status.playing,
      buffering: status.isBuffering,
      position: status.currentTime,
      duration: status.duration,
      error: status.error ?? undefined,
    });
  }, [status.playing, status.isBuffering, status.currentTime, status.duration, status.error]);

  // Advance when an ayah finishes.
  useEffect(() => {
    if (status.didJustFinish && usePlayer.getState().active) usePlayer.getState().onFinished();
  }, [status.didJustFinish]);

  // Teacher edition: who is reciting now, and optional skipping of the children's part.
  useEffect(() => {
    if (!segments) {
      if (usePlayer.getState().speaker) usePlayer.setState({ speaker: undefined });
      return;
    }
    const seg = segmentAt(segments, status.currentTime * 1000);
    if (usePlayer.getState().speaker !== seg?.speaker) usePlayer.setState({ speaker: seg?.speaker });
    if (!skipChildren || !status.playing || seg?.speaker !== 'student') return;

    const key = `${itemKey(queue[index])}@${seg.start}`;
    if (skippedFor.current === key) return; // already handled this segment
    skippedFor.current = key;
    if (seg === segments[segments.length - 1]) usePlayer.getState().onFinished();
    else player.seekTo(seg.end / 1000);
  }, [segments, status.currentTime, status.playing, skipChildren, queue, index, player]);

  return <>{children}</>;
}
