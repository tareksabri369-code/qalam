/** Local calendar day, e.g. "2026-11-27". Used to reset daily counters. */
export function todayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const toArabicDigits = (v: number | string) => String(v).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

/** Hijri date (Umm al-Qura). Returns null when the JS engine lacks the calendar data. */
export function hijriDate(d: Date = new Date()): string | null {
  for (const locale of ['ar-SA-u-ca-islamic-umalqura', 'ar-u-ca-islamic']) {
    try {
      const text = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
      // Engines without the calendar silently fall back to Gregorian; detect that.
      if (/هـ|ه/.test(text) || /رمضان|شوال|محرم|صفر|ربيع|جمادى|رجب|شعبان|القعدة|الحجة/.test(text)) return text;
    } catch {
      // try next locale
    }
  }
  return null;
}

export function gregorianDate(d: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  } catch {
    return d.toDateString();
  }
}

export type DayPart = 'morning' | 'midday' | 'evening' | 'night';

/**
 * Rough time-of-day buckets (no prayer-time calculation, which would need the user's location).
 * morning: 03:00–11:59, midday: 12:00–14:59, evening: 15:00–20:59, night: 21:00–02:59
 */
export function dayPart(d: Date = new Date()): DayPart {
  const h = d.getHours();
  if (h >= 3 && h < 12) return 'morning';
  if (h >= 12 && h < 15) return 'midday';
  if (h >= 15 && h < 21) return 'evening';
  return 'night';
}

export const greetingFor = (part: DayPart) =>
  part === 'morning' ? 'صباح الخير' : part === 'midday' ? 'طاب يومك' : part === 'evening' ? 'مساء الخير' : 'ليلة طيبة';

export const suggestedCategoryFor = (part: DayPart) =>
  part === 'morning' ? 'morning' : part === 'evening' ? 'evening' : part === 'night' ? 'sleep' : 'prayer';

export function formatTime(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? 'ص' : 'م';
  return `${toArabicDigits(h12)}:${toArabicDigits(String(minute).padStart(2, '0'))} ${suffix}`;
}
