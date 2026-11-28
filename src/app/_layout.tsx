import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Cairo_400Regular } from '@expo-google-fonts/cairo/400Regular';
import { Cairo_600SemiBold } from '@expo-google-fonts/cairo/600SemiBold';
import { Cairo_700Bold } from '@expo-google-fonts/cairo/700Bold';
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold';
import { AppThemeProvider, useAppTheme } from '@/theme/ThemeProvider';
import { fontAssets } from '@/theme/typography';
import { AudioProvider } from '@/lib/audio/AudioProvider';
import { syncReminders, useReminderNavigation } from '@/lib/notifications';
import { useSettings } from '@/store/settings';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // 1) UI font (Cairo), 2) azkar text font (Amiri), 3) Mushaf font (KFGQPC Uthmanic Hafs, bundled in assets/fonts)
  const [loaded, error] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
    ...fontAssets,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AudioProvider>
          <Shell />
        </AudioProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

/** On the web we set dir="rtl" on the root so flexbox rows and text start from the right. */
const webRTL = (Platform.OS === 'web' ? { dir: 'rtl', lang: 'ar' } : {}) as object;

function Shell() {
  const { colors, isDark } = useAppTheme();
  const reminders = useSettings((s) => s.reminders);

  useReminderNavigation();
  useEffect(() => {
    syncReminders(reminders).catch(() => {});
  }, [reminders]);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.surface, text: colors.text, primary: colors.primary, border: colors.border },
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }} {...webRTL}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </ThemeProvider>
    </View>
  );
}
