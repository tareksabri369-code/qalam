/**
 * Teacher/children timings for the Minshawi "Mu'allim" edition.
 *
 * kamalyaser31/minshawi ships one JSON file per surah, e.g. data/timings_by_surah/002_al_baqarah.json:
 *   { ayahs: [ { ayah_number, events: [ { speaker: "teacher"|"student", start_ms, end_ms }, … ] } ] }
 * Times are relative to the start of that ayah's MP3 file. We use them to:
 *   1) show who is reciting right now (الشيخ / الأطفال),
 *   2) optionally skip the children's repetition.
 */
import { TIMINGS_BASE } from './editions';
import { loadJson, saveJson } from './offline';
import { surahMeta } from '../quran';

export interface Segment {
  speaker: 'teacher' | 'student';
  start: number;
  end: number;
}
export type SurahTimings = Record<number, Segment[]>;

interface RawTimings {
  ayahs: { ayah_number: number; events: { speaker: 'teacher' | 'student'; start_ms: number; end_ms: number }[] }[];
}

const memory = new Map<number, SurahTimings>();
const inflight = new Map<number, Promise<SurahTimings | null>>();

function compact(raw: RawTimings): SurahTimings {
  const out: SurahTimings = {};
  for (const a of raw.ayahs) {
    out[a.ayah_number] = a.events.map((e) => ({ speaker: e.speaker, start: e.start_ms, end: e.end_ms }));
  }
  return out;
}

/** Load timings for a surah: memory → disk cache → network (then cached for offline use). */
export function getTimings(surah: number): Promise<SurahTimings | null> {
  const hit = memory.get(surah);
  if (hit) return Promise.resolve(hit);
  const running = inflight.get(surah);
  if (running) return running;

  const job = (async () => {
    const name = `timings-${surahMeta(surah).timing}`;
    let data = await loadJson<SurahTimings>(name);
    if (!data) {
      try {
        const res = await fetch(`${TIMINGS_BASE}/${surahMeta(surah).timing}.json`);
        if (!res.ok) return null;
        data = compact((await res.json()) as RawTimings);
        await saveJson(name, data);
      } catch {
        return null;
      }
    }
    memory.set(surah, data);
    return data;
  })().finally(() => inflight.delete(surah));

  inflight.set(surah, job);
  return job;
}

export const segmentAt = (segments: Segment[] | undefined, ms: number) =>
  segments?.find((s) => ms >= s.start && ms < s.end);
