import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import type { Category } from '@/lib/types';
import { getItems } from '@/lib/azkar';
import { useProgress } from '@/store/progress';
import { toArabicDigits } from '@/lib/date';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

interface Props {
  category: Category;
  /** "large" = home grid card, "row" = list row */
  variant?: 'large' | 'row';
  highlight?: boolean;
}

export function useCategoryProgress(categoryId: string) {
  const counts = useProgress((s) => s.counts);
  const items = getItems(categoryId);
  const total = items.reduce((n, z) => n + z.count, 0);
  const done = items.reduce((n, z) => n + Math.min(counts[z.id] ?? 0, z.count), 0);
  const completedItems = items.filter((z) => (counts[z.id] ?? 0) >= z.count).length;
  return { total, done, ratio: total ? done / total : 0, items: items.length, completedItems };
}

export function CategoryCard({ category, variant = 'large', highlight }: Props) {
  const { colors } = useAppTheme();
  const progress = useCategoryProgress(category.id);
  const open = () => router.push(`/category/${category.id}`);

  if (variant === 'row') {
    return (
      <Pressable
        onPress={open}
        style={({ pressed }) => [
          styles.row,
          { flexDirection: rtl.row, backgroundColor: pressed ? colors.primarySoft : colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.iconSm, { backgroundColor: colors.primarySoft }]}>
          <Icon name={category.icon} size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label">{category.title}</AppText>
          <ProgressBar value={progress.ratio} height={4} />
        </View>
        <AppText variant="caption">
          {toArabicDigits(progress.completedItems)}/{toArabicDigits(progress.items)}
        </AppText>
        <Icon name={rtl.forwardIcon} color={colors.textMuted} />
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${category.title}، أُنجز ${Math.round(progress.ratio * 100)} بالمائة`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: highlight ? colors.primary : colors.surface,
          borderColor: highlight ? colors.primary : colors.border,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <View style={[styles.cardTop, { flexDirection: rtl.row }]}>
        <View style={[styles.icon, { backgroundColor: highlight ? 'rgba(255,255,255,0.16)' : colors.primarySoft }]}>
          <Icon name={category.icon} size={26} color={highlight ? colors.onPrimary : colors.primary} />
        </View>
        {progress.ratio >= 1 ? <Icon name="check-decagram" color={highlight ? colors.goldSoft : colors.gold} size={22} /> : null}
      </View>
      <AppText variant="title" color={highlight ? colors.onPrimary : colors.text}>
        {category.title}
      </AppText>
      <AppText variant="caption" color={highlight ? colors.goldSoft : colors.textMuted} numberOfLines={1}>
        {category.subtitle}
      </AppText>
      <View style={{ gap: 4, marginTop: 6 }}>
        <ProgressBar
          value={progress.ratio}
          color={highlight ? colors.goldSoft : colors.primary}
          track={highlight ? 'rgba(255,255,255,0.18)' : undefined}
        />
        <AppText variant="caption" color={highlight ? colors.onPrimary : colors.textMuted}>
          {toArabicDigits(progress.completedItems)} من {toArabicDigits(progress.items)} أذكار
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 150, borderRadius: 20, borderWidth: 1, padding: 14, gap: 2 },
  cardTop: { justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  iconSm: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
