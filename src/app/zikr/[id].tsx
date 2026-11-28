import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { AppText } from '@/components/AppText';
import { QuranBlock } from '@/components/QuranBlock';
import { GradesPanel } from '@/components/GradesPanel';
import { GradeBadge } from '@/components/GradeBadge';
import { Icon } from '@/components/Icon';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts, zikrLineHeight } from '@/theme/typography';
import { getCategory, getHadith, getZikr, gradeOf, gradesVerifiedAt } from '@/lib/azkar';
import { refLabel } from '@/lib/quran';
import { queueFromRefs, usePlayer } from '@/lib/audio/player';
import { toArabicDigits } from '@/lib/date';

/** "شاشة الحديث": full text, takhrij (source), and the al-Albani / al-Huwayni comparison. */
export default function ZikrDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, zikrSize } = useAppTheme();
  const zikr = getZikr(id);

  if (!zikr) {
    return (
      <Screen header={<Header title="غير موجود" />}>
        <AppText center>هذا الذكر غير موجود.</AppText>
      </Screen>
    );
  }

  const entry = getHadith(zikr.hadith);
  const summary = gradeOf(zikr);
  const audioRefs = zikr.quran ?? zikr.audioRef;

  return (
    <Screen header={<Header title={zikr.label ?? 'تفاصيل الذكر'} subtitle={getCategory(zikr.category)?.title} />} withPlayer>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.row, { flexDirection: rtl.row }]}>
          <GradeBadge level={summary.level} label={summary.label} />
          <AppText variant="caption">التكرار: {toArabicDigits(zikr.count)}</AppText>
        </View>
        {zikr.text ? (
          <AppText center style={{ fontFamily: fonts.zikr, fontSize: zikrSize + 2, lineHeight: zikrLineHeight(zikrSize + 2) }}>
            {zikr.text}
          </AppText>
        ) : null}
        {zikr.quran ? <QuranBlock refs={zikr.quran} pre={zikr.pre} /> : null}
        {audioRefs ? (
          <Pressable
            onPress={() => usePlayer.getState().playQueue(queueFromRefs(audioRefs), zikr.label ?? 'تلاوة')}
            style={({ pressed }) => [styles.play, { flexDirection: rtl.row, backgroundColor: pressed ? colors.primaryStrong : colors.primary }]}
          >
            <Icon name="play" color={colors.onPrimary} />
            <AppText variant="label" color={colors.onPrimary}>
              استمع بصوت المنشاوي ({audioRefs.map(refLabel).join('، ')})
            </AppText>
          </Pressable>
        ) : null}
        {zikr.virtue ? (
          <AppText variant="muted">
            <AppText variant="muted" color={colors.primary} style={{ fontFamily: fonts.uiSemi }}>
              الفضل:{' '}
            </AppText>
            {zikr.virtue}
          </AppText>
        ) : null}
        {zikr.note ? <AppText variant="caption">ملاحظة: {zikr.note}</AppText> : null}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="title">المصدر والتخريج</AppText>
        {entry ? (
          <>
            <AppText>{entry.source}</AppText>
            {entry.hisn ? <AppText variant="caption">رقم الذكر في «حصن المسلم»: {toArabicDigits(entry.hisn)}</AppText> : null}
          </>
        ) : zikr.quran ? (
          <AppText>{zikr.quran.map((r) => `سورة ${refLabel(r)}`).join('، ')} — نص المصحف من مجمع الملك فهد (رواية حفص).</AppText>
        ) : (
          <AppText variant="muted">
            هذا الذكر من بيانات islambook ولم تتم مراجعة تخريجه بعد — استخدم «التحقق المباشر» بالأسفل.
          </AppText>
        )}
        {zikr.extra ? (
          <AppText variant="caption" color={colors.gold}>
            هذا الذكر موجود في قائمة islambook وليس في «حصن المسلم».
          </AppText>
        ) : null}
      </View>

      {summary.kind !== 'quran' ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <GradesPanel zikr={zikr} entry={entry} summary={summary} />
          <AppText variant="caption">
            تاريخ التحقق من أحكام قاعدة البيانات المحلية: {gradesVerifiedAt}. الأحكام منقولة بنصّها من «الدرر السنية» أو من
            تخريج «حصن المسلم» كما هو موضّح بجانب كل حكم.
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10, marginBottom: 12 },
  row: { alignItems: 'center', justifyContent: 'space-between' },
  play: { alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
});
