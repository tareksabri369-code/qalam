/**
 * Colour tokens for the "Modern Islamic Minimalist" look:
 * olive green + warm beige + a light touch of gold, with a matching dark mode.
 */
export type GradeLevel = 'sahih' | 'hasan' | 'daif' | 'very_daif' | 'mawdu' | 'unknown';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  onPrimary: string;
  gold: string;
  goldSoft: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  overlay: string;
  quranInk: string;
  quranPaper: string;
  grade: Record<GradeLevel, string>;
}

export const lightPalette: Palette = {
  bg: '#F6F1E4',
  surface: '#FFFDF7',
  surfaceAlt: '#EFE7D3',
  primary: '#4A5A36',
  primaryStrong: '#33402A',
  primarySoft: '#E2E7D4',
  onPrimary: '#FFFDF7',
  gold: '#B08D3C',
  goldSoft: '#F1E6C6',
  text: '#1F261B',
  textMuted: '#6B6A5D',
  border: '#E4DBC5',
  danger: '#B23B3B',
  overlay: 'rgba(20, 24, 18, 0.45)',
  quranInk: '#1B2117',
  quranPaper: '#FBF6E8',
  grade: {
    sahih: '#2E7D4F',
    hasan: '#2F7484',
    daif: '#B7791F',
    very_daif: '#B5472F',
    mawdu: '#9B2C2C',
    unknown: '#8A8778',
  },
};

export const darkPalette: Palette = {
  bg: '#111511',
  surface: '#1A201A',
  surfaceAlt: '#232B22',
  primary: '#A8BD8A',
  primaryStrong: '#C5D6AA',
  primarySoft: '#2C3726',
  onPrimary: '#111511',
  gold: '#D8B862',
  goldSoft: '#3A3320',
  text: '#ECE8DA',
  textMuted: '#A5A291',
  border: '#2E372D',
  danger: '#E07A6E',
  overlay: 'rgba(0, 0, 0, 0.6)',
  quranInk: '#EFE9D6',
  quranPaper: '#171C16',
  grade: {
    sahih: '#6FCF97',
    hasan: '#6EC1D1',
    daif: '#E2B04A',
    very_daif: '#E58A6A',
    mawdu: '#E06C6C',
    unknown: '#A5A291',
  },
};
