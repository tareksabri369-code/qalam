import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { CategoryCard } from '@/components/CategoryCard';
import { GradeBadge } from '@/components/GradeBadge';
import { Icon } from '@/components/Icon';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import { categories, getCategory, gradeOf, searchAzkar } from '@/lib/azkar';
import { toArabicDigits } from '@/lib/date';

/** All azkar categories + diacritics-insensitive search. */
export default function AzkarScreen() {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const results = query.trim().length >= 2 ? searchAzkar(query) : null;

  const daily = categories.filter((c) => c.home);
  const more = categories.filter((c) => !c.home);

  return (
    <Screen>
      <AppText variant="heading">الأذكار</AppText>
      <View style={[styles.search, { flexDirection: rtl.row, backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Icon name="magnify" color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث: الهم، السفر، الكرسي…"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, textAlign: 'right', fontFamily: fonts.ui }]}
          accessibilityLabel="بحث في الأذكار"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} accessibilityLabel="مسح البحث">
            <Icon name="close-circle" color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {results ? (
        <View style={{ gap: 8 }}>
          <AppText variant="caption">{toArabicDigits(results.length)} نتيجة</AppText>
          {results.map((z) => {
            const g = gradeOf(z);
            return (
              <Pressable
                key={z.id}
                onPress={() => router.push(`/zikr/${z.id}`)}
                style={({ pressed }) => [
                  styles.result,
                  { backgroundColor: pressed ? colors.primarySoft : colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.resultHead, { flexDirection: rtl.row }]}>
                  <AppText variant="caption" color={colors.gold} style={{ flex: 1 }}>
                    {getCategory(z.category)?.title}
                  </AppText>
                  <GradeBadge level={g.level} label={g.label} compact />
                </View>
                <AppText numberOfLines={3} style={{ fontFamily: fonts.zikr, fontSize: 18, lineHeight: 34 }}>
                  {z.label ?? z.text ?? z.excerpt}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          <AppText variant="title" style={styles.section}>
            الأذكار اليومية
          </AppText>
          {daily.map((c) => (
            <CategoryCard key={c.id} category={c} variant="row" />
          ))}
          <AppText variant="title" style={styles.section}>
            أدعية وتسابيح
          </AppText>
          {more.map((c) => (
            <CategoryCard key={c.id} category={c} variant="row" />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, marginVertical: 12 },
  input: { flex: 1, paddingVertical: 10, fontSize: 15 },
  section: { marginTop: 8, marginBottom: 10 },
  result: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  resultHead: { alignItems: 'center' },
});
