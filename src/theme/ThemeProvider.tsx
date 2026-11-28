import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '@/store/settings';
import { darkPalette, lightPalette, type Palette } from './palette';

export interface AppTheme {
  colors: Palette;
  isDark: boolean;
  /** Azkar text size after applying the user's scale */
  zikrSize: number;
  /** Uthmanic font size used in the Mushaf */
  quranSize: number;
}

const ThemeContext = createContext<AppTheme>({
  colors: lightPalette,
  isDark: false,
  zikrSize: 22,
  quranSize: 30,
});

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const mode = useSettings((s) => s.themeMode);
  const scale = useSettings((s) => s.zikrFontScale);
  const quranSize = useSettings((s) => s.quranFontSize);

  const value = useMemo<AppTheme>(() => {
    const isDark = mode === 'system' ? scheme === 'dark' : mode === 'dark';
    return {
      colors: isDark ? darkPalette : lightPalette,
      isDark,
      zikrSize: Math.round(22 * scale),
      quranSize,
    };
  }, [mode, scheme, scale, quranSize]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useAppTheme = () => useContext(ThemeContext);
