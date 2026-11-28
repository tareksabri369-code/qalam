import type { ScholarId } from './types';

/**
 * Scholars whose rulings the app can show.
 * `dorarId` is the value of the `m[]` filter on dorar.net (the "المحدث" select list).
 * These ids were read from dorar.net on 2026-11-27 — note that Sheikh Abu Ishaq al-Huwayni
 * (1440) was recently added to Dorar's list and the public mirror
 * (AhmedElTabarani/dorar-hadith-api, data/mohdith.json) does not contain him yet.
 */
export const SCHOLARS: Record<ScholarId, { name: string; full: string; dorarId: number }> = {
  albani: { name: 'الألباني', full: 'الشيخ محمد ناصر الدين الألباني', dorarId: 1420 },
  huwayni: { name: 'الحويني', full: 'الشيخ أبو إسحاق الحويني', dorarId: 1440 },
  ibnbaz: { name: 'ابن باز', full: 'الشيخ عبد العزيز بن باز', dorarId: 1419 },
  arnaut: { name: 'الأرناؤوط', full: 'الشيخ شعيب الأرناؤوط', dorarId: 1438 },
};

/** The two scholars compared side by side in the UI (as requested). */
export const PRIMARY_PAIR: ScholarId[] = ['albani', 'huwayni'];
export const OTHER_SCHOLARS: ScholarId[] = ['ibnbaz', 'arnaut'];

/** Map the "المحدث" name printed by Dorar to our id. */
export function scholarFromDorarName(name: string): ScholarId | undefined {
  const n = name.replace(/\s+/g, ' ').trim();
  if (n.includes('الألباني')) return 'albani';
  if (n.includes('الحويني')) return 'huwayni';
  if (n.includes('ابن باز')) return 'ibnbaz';
  if (n.includes('الأرناؤوط') || n.includes('الأرناووط')) return 'arnaut';
  return undefined;
}
