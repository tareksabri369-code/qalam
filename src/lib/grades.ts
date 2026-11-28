import type { GradeLevel, HadithEntry, Ruling, ScholarId, Zikr } from './types';

/** Strip Arabic diacritics so "حسّن" and "حسن" compare equal. */
const plain = (s: string) => s.replace(/[ً-ٰٟـ]/g, '');

/**
 * Turn a verbatim ruling ("إسناده حسن", "صحيح دون قوله: ثلاث مرار", "منكر"...) into a level.
 * Order matters: the most severe terms are checked first.
 */
export function classify(text: string): GradeLevel {
  const t = plain(text);
  if (/موضوع|باطل|لا أصل له|كذب/.test(t)) return 'mawdu';
  if (/ضعيف جدا|منكر|(^|\s)واه(\s|$)|متروك/.test(t)) return 'very_daif';
  if (/^\s*صحيح دون/.test(t)) return 'sahih';
  if (/ضعيف|شاذ|معضل|منقطع|لم أجده/.test(t)) return 'daif';
  if (/حسن صحيح/.test(t)) return 'sahih';
  if (/صحح|صحيح/.test(t)) return 'sahih';
  if (/حسن|جيد|قوي|لا بأس به/.test(t)) return 'hasan';
  return 'unknown';
}

export const LEVEL_LABEL: Record<GradeLevel, string> = {
  sahih: 'صحيح',
  hasan: 'حسن',
  daif: 'ضعيف',
  very_daif: 'ضعيف جدًا',
  mawdu: 'موضوع',
  unknown: 'غير محدد',
};

export const isAccepted = (l: GradeLevel) => l === 'sahih' || l === 'hasan';

export type RatedRuling = Ruling & { level: GradeLevel };

export interface ScholarView {
  /** The ruling used for comparison (first non-partial, non-retracted one) */
  primary?: RatedRuling;
  all: RatedRuling[];
}

export interface GradeSummary {
  kind: 'quran' | 'sahihayn' | 'graded' | 'ungraded';
  /** Headline level (Sahihayn → sahih; else al-Albani's primary ruling; else first ruling) */
  level: GradeLevel;
  label: string;
  byScholar: Partial<Record<ScholarId, ScholarView>>;
  /** Two or more scholars disagree about acceptance (accepted vs. weak) */
  disagreement: boolean;
  /** Different grades but all accepted, e.g. صحيح vs حسن */
  levelDifference: boolean;
  /** al-Albani graded it differently in different books */
  albaniVaries: boolean;
}

const SAHIHAYN_LABEL = { bukhari: 'رواه البخاري', muslim: 'رواه مسلم', both: 'متفق عليه' } as const;

export function summarize(zikr: Pick<Zikr, 'quran' | 'source'>, entry?: HadithEntry): GradeSummary {
  const byScholar: Partial<Record<ScholarId, ScholarView>> = {};
  for (const r of entry?.rulings ?? []) {
    const rated: RatedRuling = { ...r, level: classify(r.text) };
    const view = (byScholar[r.by] ??= { all: [] });
    view.all.push(rated);
    if (!view.primary && !r.partial && !r.retracted) view.primary = rated;
  }

  const primaries = Object.values(byScholar)
    .map((v) => v?.primary)
    .filter((p): p is RatedRuling => !!p);
  const acceptance = new Set(primaries.map((p) => isAccepted(p.level)));
  const levels = new Set(primaries.map((p) => p.level));

  const albaniCore = (byScholar.albani?.all ?? []).filter((r) => !r.partial && !r.retracted);
  const albaniVaries = new Set(albaniCore.map((r) => isAccepted(r.level))).size > 1;

  const base = {
    byScholar,
    disagreement: acceptance.size > 1,
    levelDifference: acceptance.size === 1 && levels.size > 1,
    albaniVaries,
  };

  if (!entry) {
    if (zikr.quran?.length) return { ...base, kind: 'quran', level: 'sahih', label: 'قرآن كريم' };
    return { ...base, kind: 'ungraded', level: 'unknown', label: 'لم يُراجَع الحكم بعد' };
  }
  if (entry.sahihayn) {
    return { ...base, kind: 'sahihayn', level: 'sahih', label: `صحيح — ${SAHIHAYN_LABEL[entry.sahihayn]}` };
  }
  const head = byScholar.albani?.primary ?? primaries[0];
  if (head) return { ...base, kind: 'graded', level: head.level, label: LEVEL_LABEL[head.level] };
  return { ...base, kind: 'ungraded', level: 'unknown', label: 'لم يُراجَع الحكم بعد' };
}
