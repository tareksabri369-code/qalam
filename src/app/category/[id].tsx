import { useCallback, useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '@/components/Header';
import { AppText } from '@/components/AppText';
import { ZikrCard } from '@/components/ZikrCard';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { AudioBar } from '@/components/AudioBar';
import { Icon } from '@/components/Icon';
import { useCategoryProgress } from '@/components/CategoryCard';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { getCategory, getItems } from '@/lib/azkar';
import { toArabicDigits } from '@/lib/date';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import type { Zikr } from '@/lib/types';

/** A category screen: every zikr as a card with its own counter and progress bar. */
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const category = getCategory(id);
  const items = getItems(id);

  const counts = useProgress((s) => s.counts);
  const increment = useProgress((s) => s.increment);
  const resetMany = useProgress((s) => s.resetMany);
  const markCategoryDone = useProgress((s) => s.markCategoryDone);
  const ensureToday = useProgress((s) => s.ensureToday);
  const showCounter = useSettings((s) => s.showCounter);
  const collapseDone = useSettings((s) => s.collapseDone);
  const setSettings = useSettings((s) => s.set);
  const progress = useCategoryProgress(id);
  const listRef = useRef<FlatList<Zikr>>(null);

  useEffect(ensureToday, [ensureToday]);
  useEffect(() => {
    if (progress.ratio >= 1 && items.length) markCategoryDone(id);
  }, [progress.ratio, id, items.length, markCategoryDone]);

  const onReset = useCallback((zid: string) => resetMany([zid]), [resetMany]);

  // When a zikr is completed, gently scroll to the next unfinished one.
  const onComplete = useCallback(
    (zid: string) => {
      const index = items.findIndex((z) => z.id === zid);
      const counts = useProgress.getState().counts;
      const next = items.findIndex((z, i) => i > index && (counts[z.id] ?? 0) < z.count);
      if (next > 0) setTimeout(() => listRef.current?.scrollToIndex({ index: next, animated: true, viewPosition: 0.1 }), 350);
    },
    [items],
  );

  if (!category) {
    return (
      <View style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <Header title="غير موجود" />
        <AppText center>هذا التصنيف غير موجود.</AppText>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <Header
        title={category.title}
        subtitle={`${toArabicDigits(progress.completedItems)} من ${toArabicDigits(progress.items)} — ${category.subtitle}`}
        actions={
          <>
            <IconButton
              name={showCounter ? 'eye-off-outline' : 'eye-outline'}
              label={showCounter ? 'إخفاء العداد' : 'إظهار العداد'}
              onPress={() => setSettings({ showCounter: !showCounter })}
            />
            <IconButton name="restart" label="إعادة كل العدادات" onPress={() => resetMany(items.map((z) => z.id))} />
          </>
        }
      />
      {showCounter ? (
        <View style={styles.progress}>
          <ProgressBar value={progress.ratio} height={8} />
        </View>
      ) : null}
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(z) => z.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
        onScrollToIndexFailed={(info) =>
          setTimeout(() => listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true }), 100)
        }
        ListHeaderComponent={
          progress.ratio >= 1 ? (
            <View style={[styles.doneBanner, { flexDirection: rtl.row, backgroundColor: colors.primarySoft }]}>
              <Icon name="check-decagram" color={colors.primary} size={28} />
              <View style={{ flex: 1 }}>
                <AppText variant="label" color={colors.primary}>
                  أتممت {category.title} اليوم
                </AppText>
                <AppText variant="caption">تقبّل الله منك. تُصفَّر العدادات تلقائيًا مع بداية يوم جديد.</AppText>
              </View>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <ZikrCard
            zikr={item}
            count={counts[item.id] ?? 0}
            showCounter={showCounter}
            collapseDone={collapseDone}
            onCount={increment}
            onReset={onReset}
            onComplete={onComplete}
          />
        )}
      />
      <View style={{ paddingBottom: insets.bottom }}>
        <AudioBar />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  progress: { paddingHorizontal: 14, paddingTop: 8 },
  doneBanner: { alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, marginBottom: 12 },
});
