import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { GradeLevel } from '@/lib/types';
import { rtl } from '@/theme/rtl';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface Props {
  level: GradeLevel;
  label: string;
  icon?: string;
  compact?: boolean;
}

const ICONS: Record<GradeLevel, string> = {
  sahih: 'check-decagram',
  hasan: 'check-circle-outline',
  daif: 'alert-circle-outline',
  very_daif: 'alert-octagon-outline',
  mawdu: 'close-octagon-outline',
  unknown: 'help-circle-outline',
};

/** Coloured pill showing a hadith grade. */
export function GradeBadge({ level, label, icon, compact }: Props) {
  const { colors, isDark } = useAppTheme();
  const tone = colors.grade[level];
  return (
    <View
      accessibilityLabel={`درجة الحديث: ${label}`}
      style={[
        styles.badge,
        { flexDirection: rtl.row, borderColor: tone, backgroundColor: isDark ? 'transparent' : `${tone}14` },
        compact && styles.compact,
      ]}
    >
      <Icon name={icon ?? ICONS[level]} size={compact ? 14 : 16} color={tone} />
      <AppText variant="caption" color={tone} style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  compact: { paddingHorizontal: 8, paddingVertical: 0 },
  text: { fontFamily: 'Cairo_600SemiBold' },
});
