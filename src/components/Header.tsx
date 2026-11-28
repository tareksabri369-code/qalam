import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface Props {
  title: string;
  subtitle?: string;
  back?: boolean;
  actions?: ReactNode;
}

/** Simple RTL header: back arrow on the right, title, actions on the left. */
export function Header({ title, subtitle, back = true, actions }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.bar, { flexDirection: rtl.row, borderBottomColor: colors.border, backgroundColor: colors.bg }]}>
      {back ? (
        <IconButton
          name={rtl.backIcon}
          label="رجوع"
          size={26}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      ) : null}
      <View style={styles.titles}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.actions, { flexDirection: rtl.row }]}>{actions}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  titles: { flex: 1, paddingHorizontal: 6 },
  actions: { alignItems: 'center' },
});
