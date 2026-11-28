/**
 * Single access point for all azkar data.
 *
 *  - src/data/azkar.json          curated categories + items (Hisn al-Muslim + islambook texts, proof-read)
 *  - src/data/hadith-grades.json  local grading database (al-Albani, Ibn Baz, al-Arna'ut, slot for al-Huwayni)
 *  - src/data/generated/islambook.json  tasbeeh + Quranic duas converted from nawafalqari/ayah adkar.json
 *
 * Everything is bundled with the app, so azkar work 100% offline from the first launch.
 */
import curated from '@/data/azkar.json';
import gradesDb from '@/data/hadith-grades.json';
import islambook from '@/data/generated/islambook.json';
import type { Category, CategoryId, HadithEntry, Zikr } from './types';
import { summarize, type GradeSummary } from './grades';

export const categories = curated.categories as Category[];
export const homeCategories = categories.filter((c) => c.home);

const hadiths = gradesDb.hadiths as unknown as Record<string, HadithEntry>;
export const gradesVerifiedAt = gradesDb.verifiedAt;

const curatedItems: Zikr[] = (curated.items as Omit<Zikr, 'source'>[]).map((z) => ({ ...z, source: 'curated' }));
const islambookItems: Zikr[] = [
  ...(islambook.tasbeeh as Omit<Zikr, 'source'>[]),
  ...(islambook.quran_duas as Omit<Zikr, 'source'>[]),
  ...(islambook.prophets_duas as Omit<Zikr, 'source'>[]),
].map((z) => ({ ...z, source: 'islambook' }));

const allItems = [...curatedItems, ...islambookItems];
const byId = new Map(allItems.map((z) => [z.id, z]));
const byCategory = new Map<CategoryId, Zikr[]>();
for (const z of allItems) {
  const list = byCategory.get(z.category) ?? [];
  list.push(z);
  byCategory.set(z.category, list);
}

export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getItems = (id: CategoryId | string) => byCategory.get(id as CategoryId) ?? [];
export const getZikr = (id: string) => byId.get(id);
export const getHadith = (key?: string) => (key ? hadiths[key] : undefined);

const summaryCache = new Map<string, GradeSummary>();
/** Grade summary for a zikr (memoised — the data is static). */
export function gradeOf(z: Zikr): GradeSummary {
  let s = summaryCache.get(z.id);
  if (!s) {
    s = summarize(z, getHadith(z.hadith));
    summaryCache.set(z.id, s);
  }
  return s;
}

/** Total repetitions in a category — used for the category progress bar. */
export const totalCount = (id: CategoryId | string) => getItems(id).reduce((sum, z) => sum + z.count, 0);

const AR_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
export const normalizeArabic = (s: string) =>
  s.replace(AR_MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();

/** Diacritics-insensitive search across text, label, virtue and excerpt. */
export function searchAzkar(query: string, limit = 40): Zikr[] {
  const q = normalizeArabic(query.trim());
  if (q.length < 2) return [];
  return allItems
    .filter((z) => normalizeArabic([z.label, z.text, z.excerpt, z.virtue].filter(Boolean).join(' ')).includes(q))
    .slice(0, limit);
}
