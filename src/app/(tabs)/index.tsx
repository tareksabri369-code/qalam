import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { CategoryCard, useCategoryProgress } from '@/components/CategoryCard';
import { QuranText } from '@/components/QuranText';
import { IconButton } from '@/components/IconButton';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import { getCategory, getItems, homeCategories } from '@/lib/azkar';
import { dayPart, greetingFor, gregorianDate, hijriDate, suggestedCategoryFor, toArabicDigits, todayKey } from '@/lib/date';
import { useNow } from '@/lib/useNow';
import { expandRefs, refLabel, snippet } from '@/lib/quran';
import { queueFromRefs, usePlayer } from '@/lib/audio/player';
import { streakOf, useProgress } from '@/store/progress';
import { useTasbeeh } from '@/store/tasbeeh';

/** A Quranic dua that changes every day (deterministic by date, works offline). */
function dailyDua(now: Date) {
  const duas = getItems('quran_duas');
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  return duas[dayOfYear % duas.length];
}

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const now = useNow();
  const day = todayKey(now);
  const part = dayPart(now);
  const suggestion = getCategory(suggestedCategoryFor(part))!;
  const suggestionProgress = useCategoryProgress(suggestion.id);
  const completedDays = useProgress((s) => s.completedDays);
  const lifetime = useTasbeeh((s) => s.lifetime);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute once per calendar day, not every minute
  const dua = useMemo(() => dailyDua(now), [day]);
  const hijri = useMemo(() => hijriDate(now), [day]); // eslint-disable-line react-hooks/exhaustive-deps
  const streak = Math.max(streakOf(completedDays.morning), streakOf(completedDays.evening));

  return (
    <Screen>
      {/* Greeting + dates */}
      <View style={[styles.hero, { flexDirection: rtl.row }]}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.gold}>
            {gregorianDate(now)}
            {hijri ? `  •  ${hijri}` : ''}
          </AppText>
          <AppText variant="heading">{greetingFor(part)}</AppText>
          <QuranText verses={[{ s: 13, a: 28, text: snippet(13, 28) ?? '' }]} size={19} align="right" />
        </View>
        <IconButton name="magnify" label="بحث في الأذكار" onPress={() => router.push('/azkar')} />
      </View>

      {/* Suggested azkar for the current time of day */}
      <Pressable
        onPress={() => router.push(`/category/${suggestion.id}`)}
        style={({ pressed }) => [styles.suggest, { backgroundColor: colors.primary, opacity: pressed ? 0.92 : 1 }]}
      >
        <View style={[styles.suggestTop, { flexDirection: rtl.row }]}>
          <View style={[styles.suggestIcon, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
            <Icon name={suggestion.icon} size={30} color={colors.goldSoft} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.goldSoft}>
              مقترح الآن
            </AppText>
            <AppText variant="title" color={colors.onPrimary}>
              {suggestion.title}
            </AppText>
          </View>
          {streak > 0 ? (
            <View style={[styles.streak, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
              <AppText variant="caption" color={colors.goldSoft}>
                🔥 {toArabicDigits(streak)} يوم متتالي
              </AppText>
            </View>
          ) : null}
        </View>
        <ProgressBar value={suggestionProgress.ratio} color={colors.goldSoft} track="rgba(255,255,255,0.2)" height={8} />
        <AppText variant="caption" color={colors.onPrimary}>
          {suggestionProgress.ratio >= 1
            ? 'أتممتها اليوم — تقبّل الله منك'
            : `أنجزت ${toArabicDigits(Math.round(suggestionProgress.ratio * 100))}٪ — ابدأ الآن`}
        </AppText>
      </Pressable>

      {/* Big category cards */}
      <AppText variant="title" style={styles.section}>
        الأذكار اليومية
      </AppText>
      <View style={[styles.grid, { flexDirection: rtl.row }]}>
        {homeCategories.map((c) => (
          <View key={c.id} style={styles.gridItem}>
            <CategoryCard category={c} />
          </View>
        ))}
      </View>

      {/* Electronic sebha */}
      <Pressable
        onPress={() => router.push('/tasbeeh')}
        style={({ pressed }) => [
          styles.tasbeeh,
          { flexDirection: rtl.row, backgroundColor: pressed ? colors.primarySoft : colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.suggestIcon, { backgroundColor: colors.goldSoft }]}>
          <Icon name="circle-slice-8" size={28} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title">السبحة الإلكترونية</AppText>
          <AppText variant="caption">عدّاد تفاعلي مع اهتزاز خفيف — إجمالي تسبيحك: {toArabicDigits(lifetime)}</AppText>
        </View>
        <Icon name={rtl.forwardIcon} color={colors.textMuted} />
      </Pressable>

      {/* Daily Quranic dua in the Uthmanic font + Minshawi audio */}
      {dua?.quran ? (
        <View style={[styles.dua, { backgroundColor: colors.quranPaper, borderColor: colors.goldSoft }]}>
          <View style={[styles.duaHead, { flexDirection: rtl.row }]}>
            <AppText variant="label" color={colors.gold} style={{ flex: 1 }}>
              دعاء قرآني لليوم
            </AppText>
            <IconButton
              name="play-circle-outline"
              label="استمع بصوت المنشاوي"
              onPress={() => usePlayer.getState().playQueue(queueFromRefs(dua.quran!), 'دعاء قرآني لليوم')}
            />
          </View>
          <QuranText
            size={24}
            verses={expandRefs(dua.quran).map(({ s, a }) => ({ s, a, text: snippet(s, a) ?? '' }))}
          />
          <AppText variant="caption" center style={{ fontFamily: fonts.zikr }}>
            ﴿{dua.quran.map(refLabel).join('، ')}﴾
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'flex-start', marginBottom: 14 },
  suggest: { borderRadius: 22, padding: 16, gap: 10 },
  suggestTop: { alignItems: 'center', gap: 12 },
  suggestIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  streak: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  section: { marginTop: 20, marginBottom: 10 },
  grid: { flexWrap: 'wrap', marginHorizontal: -6 },
  gridItem: { width: '50%', padding: 6 },
  tasbeeh: { alignItems: 'center', gap: 12, borderRadius: 20, borderWidth: 1, padding: 14, marginTop: 14 },
  dua: { borderRadius: 20, borderWidth: 1, padding: 14, marginTop: 14, gap: 4 },
  duaHead: { alignItems: 'center' },
});
