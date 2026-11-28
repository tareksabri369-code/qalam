import { View } from 'react-native';
import { BottomTabBar, Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/typography';
import { Icon } from '@/components/Icon';
import { AudioBar } from '@/components/AudioBar';

const TABS = [
  { name: 'index', title: 'الرئيسية', icon: 'home-variant-outline' },
  { name: 'azkar', title: 'الأذكار', icon: 'format-list-checks' },
  { name: 'mushaf', title: 'المصحف', icon: 'book-open-page-variant' },
  { name: 'settings', title: 'الإعدادات', icon: 'cog-outline' },
] as const;

export default function TabsLayout() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      // The mini player sits right above the tab bar on every tab.
      tabBar={(props) => (
        <View>
          <AudioBar />
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        // Cairo has tall ascenders/descenders, so give the bar enough height for icon + label.
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 72 + insets.bottom,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 4),
        },
        // Cairo's glyph box is ~1.9× the font size. The label is single-line (overflow hidden),
        // so if the item is too short, flexbox squeezes the label and cuts off the parts of the
        // letters below the line (ر، ي، إ). Item = 5 + 28 (icon) + 22 (label) + 5 ≤ 64px row.
        tabBarLabelStyle: { fontFamily: fonts.uiSemi, fontSize: 11, lineHeight: 22 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, size }) => <Icon name={t.icon} color={color} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
