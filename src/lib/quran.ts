/**
 * Quran text helpers.
 *
 * Text source: King Fahd Glorious Quran Printing Complex (KFGQPC) — "hafsData_v18",
 * the exact text that the KFGQPC HAFS Uthmanic Script font (v18) was designed for.
 * Each ayah ends with a no-break space + Arabic-Indic digits (e.g. "… ٱلرَّحِيمِ ١");
 * the font itself draws the decorated end-of-ayah circle around those digits,
 * so we must NOT add U+06DD (that would draw a second, empty ornament).
 */
import surahIndex from '@/data/generated/quran/surahs.json';
import snippets from '@/data/generated/quran-snippets.json';
import { surahLoaders, type VerseRow } from '@/data/generated/quran/loaders';
import type { QuranRef } from './types';
import { toArabicDigits } from './date';

export interface SurahMeta {
  n: number;
  name: string;
  plain: string;
  en: string;
  ayahs: number;
  page: number;
  juz: number;
  /** File stem of the Minshawi per-surah timing file, e.g. "002_al_baqarah" */
  timing: string;
}
export type { VerseRow };

export const SURAHS = surahIndex as SurahMeta[];
export const surahMeta = (n: number) => SURAHS[n - 1];

/** Basmala exactly as printed in the KFGQPC text (1:1) without its ayah number. */
export const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

/** Surahs that start with a basmala that is NOT counted as an ayah. */
export const needsBasmala = (surah: number) => surah !== 1 && surah !== 9;

const cache = new Map<number, VerseRow[]>();

/** Lazily load one surah (a separate JSON chunk). */
export async function loadSurah(n: number): Promise<VerseRow[]> {
  const hit = cache.get(n);
  if (hit) return hit;
  // Metro returns the JSON either as the module itself or under `default`, depending on platform.
  const mod = (await surahLoaders[n]()) as VerseRow[] | { default: VerseRow[] };
  const rows = Array.isArray(mod) ? mod : mod.default;
  cache.set(n, rows);
  return rows;
}

/** Ayah text for azkar (pre-extracted at build time, available synchronously & offline). */
export const snippet = (s: number, a: number): string | undefined =>
  (snippets as Record<string, string>)[`${s}:${a}`];

/** Expand refs into a flat list of [surah, ayah] pairs. */
export function expandRefs(refs: QuranRef[]): { s: number; a: number }[] {
  const out: { s: number; a: number }[] = [];
  for (const r of refs) {
    const from = r.from ?? 1;
    const to = r.to ?? surahMeta(r.s).ayahs;
    for (let a = from; a <= to; a++) out.push({ s: r.s, a });
  }
  return out;
}

/** Remove the trailing ayah number (useful for share/copy text). */
export const stripAyahNumber = (text: string) => text.replace(/[ \s]*[٠-٩]+\s*$/, '');

export function refLabel(r: QuranRef): string {
  const meta = surahMeta(r.s);
  if (r.from == null) return `سورة ${meta.name}`;
  return r.from === r.to || r.to == null
    ? `${meta.name}: ${toArabicDigits(r.from)}`
    : `${meta.name}: ${toArabicDigits(r.from)}–${toArabicDigits(r.to)}`;
}

/** Find which page a given ayah is on (needs the surah loaded). */
export const pageOf = (rows: VerseRow[], ayah: number) => rows.find((r) => r[0] === ayah)?.[2];
