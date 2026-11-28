/**
 * Recitations of Sheikh Muhammad Siddiq al-Minshawi.
 *
 * Every edition follows the EveryAyah naming convention: one MP3 per ayah named
 * SSSAAA.mp3 (3-digit surah + 3-digit ayah), e.g. 002255.mp3 = Ayat al-Kursi.
 *
 *  - minshawi_teacher: "al-Mushaf al-Mu'allim" (teacher + children repeating), built on the
 *    1965 second radio khatma. Source: github.com/kamalyaser31/minshawi (MIT). Served from
 *    raw.githubusercontent.com, which sends `Access-Control-Allow-Origin: *`, so it can also
 *    be cached for offline use in the web build. Comes with millisecond timings that tell
 *    us when the sheikh recites and when the children repeat.
 *  - minshawi_murattal: the classic Murattal recitation from everyayah.com.
 */
export type EditionId = 'minshawi_teacher' | 'minshawi_murattal';

export interface Edition {
  id: EditionId;
  title: string;
  short: string;
  /** Builds the remote URL of one ayah file */
  url: (key: string) => string;
  /** True when per-ayah speaker timings (teacher/children) are available */
  hasTimings: boolean;
  credit: string;
}

export const EDITIONS: Record<EditionId, Edition> = {
  minshawi_teacher: {
    id: 'minshawi_teacher',
    title: 'المنشاوي — المصحف المعلّم (مع ترديد الأطفال)',
    short: 'المصحف المعلّم',
    url: (key) => `https://raw.githubusercontent.com/kamalyaser31/minshawi/main/Minshawy_Teacher_128kbps/${key}.mp3`,
    hasTimings: true,
    credit: 'github.com/kamalyaser31/minshawi — MIT',
  },
  minshawi_murattal: {
    id: 'minshawi_murattal',
    title: 'المنشاوي — المصحف المرتّل',
    short: 'المصحف المرتّل',
    url: (key) => `https://everyayah.com/data/Minshawy_Murattal_128kbps/${key}.mp3`,
    hasTimings: false,
    credit: 'everyayah.com',
  },
};

export const DEFAULT_EDITION: EditionId = 'minshawi_teacher';

const pad3 = (n: number) => String(n).padStart(3, '0');

/** EveryAyah file key, e.g. ayahKey(2, 255) === "002255" */
export const ayahKey = (surah: number, ayah: number) => `${pad3(surah)}${pad3(ayah)}`;

/** Base URL of the per-surah timing files in the same GitHub repo. */
export const TIMINGS_BASE = 'https://raw.githubusercontent.com/kamalyaser31/minshawi/main/data/timings_by_surah';
