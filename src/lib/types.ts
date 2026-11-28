import type { GradeLevel } from '@/theme/palette';

export type { GradeLevel };

export type CategoryId =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'waking'
  | 'travel'
  | 'distress'
  | 'prayer'
  | 'tasbeeh'
  | 'quran_duas'
  | 'prophets_duas';

export interface Category {
  id: CategoryId;
  title: string;
  subtitle: string;
  /** MaterialCommunityIcons glyph name */
  icon: string;
  /** Show as a big card on the home screen */
  home?: boolean;
}

/** A reference to Quran ayahs. `from`/`to` omitted = the whole surah. */
export interface QuranRef {
  s: number;
  from?: number;
  to?: number;
}

export interface Zikr {
  id: string;
  category: CategoryId;
  /** Arabic text (hadith wording). Optional for purely Quranic items. */
  text?: string;
  /** Short title shown above the text, e.g. "سيد الاستغفار" */
  label?: string;
  /** Text to recite before the Quranic part, e.g. isti'adha */
  pre?: string;
  /** How many times to repeat */
  count: number;
  virtue?: string;
  note?: string;
  /** Key in hadith-grades.json */
  hadith?: string;
  /** Ayahs rendered in the Uthmanic font (and playable with Minshawi audio) */
  quran?: QuranRef[];
  /** Ayahs quoted inside a hadith text — playable, but the hadith text is what we display */
  audioRef?: QuranRef[];
  /** Whole surahs that the zikr asks to read; shown as "open in Mushaf" buttons */
  surahs?: number[];
  /** Imla'i excerpt of a Quranic dua (islambook data) */
  excerpt?: string;
  /** Present in the islambook list but not in Hisn al-Muslim */
  extra?: boolean;
  source: 'curated' | 'islambook';
}

export type ScholarId = 'albani' | 'huwayni' | 'ibnbaz' | 'arnaut';

export interface Ruling {
  by: ScholarId;
  /** Verbatim wording of the ruling, e.g. "إسناده حسن" */
  text: string;
  book: string;
  ref: string;
  /** dorar = verified on dorar.net; hisn = quoted by Hisn al-Muslim; user = added in-app; live = fetched now */
  via: 'dorar' | 'hisn' | 'user' | 'live';
  note?: string;
  /** Concerns only part of the wording (an addition / another narration) */
  partial?: boolean;
  /** The scholar later changed this ruling */
  retracted?: boolean;
}

export interface HadithEntry {
  /** Takhrij: where the hadith is narrated */
  source: string;
  /** Number in Hisn al-Muslim */
  hisn?: number;
  sahihayn?: 'bukhari' | 'muslim' | 'both';
  /** Search phrase used for the live Dorar lookup */
  dorar?: string;
  rulings: Ruling[];
}
