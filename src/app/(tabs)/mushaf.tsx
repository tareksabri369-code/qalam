import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import { SURAHS, type SurahMeta } from '@/lib/quran';
import { normalizeArabic } from '@/lib/azkar';
import { toArabicDigits } from '@/lib/date';
import { useDownloads } from '@/store/downloads';
import { useSettings } from '@/store/settings';
import { EDITIONS } from '@/lib/audio/editions';

/** شاشة المصحف: the 114 surahs, searchable, with offline-download badges. */
export default function MushafScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const edition = useSettings((s) => s.edition);
  const downloaded = useDownloads((s) => s.done[edition] ?? []);

  const list = useMemo(() => {
    const query = normalizeArabic(q.trim());
    if (!query) return SURAHS;
    return SURAHS.filter((s) => normalizeArabic(s.name).includes(query) || String(s.n) === q.trim() || s.en.toLowerCase().includes(q.trim().toLowerCase()));
  }, [q]);

  const renderItem = ({ item }: { item: SurahMeta }) => (
    <Pressable
      onPress={() => router.push(`/surah/${item.n}`)}
      style={({ pressed }) => [
        styles.row,
        { flexDirection: rtl.row, backgroundColor: pressed ? colors.primarySoft : colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.num, { borderColor: colors.gold }]}>
        <AppText variant="label" color={colors.gold} center>
          {toArabicDigits(item.n)}
        </AppText>
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={{ fontFamily: fonts.quran, fontSize: 24, lineHeight: 44, color: colors.quranInk }}>{item.name}</AppText>
        <AppText variant="caption">
          {toArabicDigits(item.ayahs)} آية • الجزء {toArabicDigits(item.juz)} • صفحة {toArabicDigits(item.page)}
        </AppText>
      </View>
      {downloaded.includes(item.n) ? <Icon name="download-circle" color={colors.primary} /> : null}
      <Icon name={rtl.forwardIcon} color={colors.textMuted} />
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <View style={styles.head}>
        <AppText variant="heading">المصحف</AppText>
        <AppText variant="caption">
          الرسم العثماني بخط مجمع الملك فهد (حفص) • التلاوة: {EDITIONS[edition].title}
        </AppText>
        <View style={[styles.search, { flexDirection: rtl.row, backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Icon name="magnify" color={colors.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="ابحث باسم السورة أو رقمها"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, textAlign: 'right', fontFamily: fonts.ui }]}
          />
        </View>
      </View>
      <FlatList
        data={list}
        keyExtractor={(s) => String(s.n)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 30 }}
        initialNumToRender={20}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { paddingHorizontal: 16, paddingTop: 16, gap: 4 },
  search: { alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, marginVertical: 10 },
  input: { flex: 1, paddingVertical: 10, fontSize: 15 },
  row: { alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 },
  num: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
