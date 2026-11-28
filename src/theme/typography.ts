/**
 * Font families are registered in src/app/_layout.tsx with expo-font.
 * On Android and iOS a custom font must be referenced by the exact name it was
 * loaded under, so we never rely on `fontWeight` for custom fonts — each weight
 * is its own family name.
 */
export const fonts = {
  ui: 'Cairo_400Regular',
  uiSemi: 'Cairo_600SemiBold',
  uiBold: 'Cairo_700Bold',
  zikr: 'Amiri_400Regular',
  zikrBold: 'Amiri_700Bold',
  /** KFGQPC HAFS Uthmanic Script v18 — the Madinah Mushaf style (calligrapher: Uthman Taha). */
  quran: 'UthmanicHafs',
} as const;

/** Map of family name -> font module, consumed by useFonts(). */
export const fontAssets = {
  [fonts.quran]: require('../../assets/fonts/UthmanicHafs_V18.ttf'),
};

export const sizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
};

/** Generous line-height for fully vocalised Arabic so marks above/below never clip. */
export const zikrLineHeight = (fontSize: number) => Math.round(fontSize * 1.95);
export const quranLineHeight = (fontSize: number) => Math.round(fontSize * 2.15);
