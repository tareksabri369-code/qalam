import { memo } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, zikrLineHeight } from '@/theme/typography';
import { rtl } from '@/theme/rtl';
import type { Zikr } from '@/lib/types';
import { gradeOf } from '@/lib/azkar';
import { toArabicDigits } from '@/lib/date';
import { refLabel, snippet, stripAyahNumber, expandRefs } from '@/lib/quran';
import { queueFromRefs, usePlayer } from '@/lib/audio/player';
import { doneFeedback, tapFeedback } from '@/lib/haptics';
import { AppText } from './AppText';
import { GradeBadge } from './GradeBadge';
import { IconButton } from './IconButton';
import { ProgressBar } from './ProgressBar';
import { QuranBlock } from './QuranBlock';
import { Icon } from './Icon';

interface Props {
  zikr: Zikr;
  count: number;
  showCounter: boolean;
  collapseDone?: boolean;
  onCount: (id: string, target: number) => number;
  onReset: (id: string) => void;
  onComplete?: (id: string) => void;
}

/** One zikr: text (Amiri) or Quran (Uthmanic), grade badges, tap-to-count with haptics, progress bar. */
export const ZikrCard = memo(function ZikrCard({ zikr, count, showCounter, collapseDone, onCount, onReset, onComplete }: Props) {
  const { colors, zikrSize } = useAppTheme();
  const grade = gradeOf(zikr);
  const done = count >= zikr.count;
  const audioRefs = zikr.quran ?? zikr.audioRef;

  const handleTap = () => {
    if (!showCounter || done) return;
    const next = onCount(zikr.id, zikr.count);
    if (next >= zikr.count) {
      doneFeedback();
      onComplete?.(zikr.id);
    } else tapFeedback();
  };

  const play = () => audioRefs && usePlayer.getState().playQueue(queueFromRefs(audioRefs), zikr.label ?? 'تلاوة');

  const share = () => {
    const quran = zikr.quran ? expandRefs(zikr.quran).map(({ s, a }) => stripAyahNumber(snippet(s, a) ?? '')).join(' ') : '';
    const body = [zikr.label, zikr.text, quran, zikr.excerpt].filter(Boolean).join('\n');
    Share.share({ message: `${body}\n\n— من تطبيق أذكار المسلم` }).catch(() => {});
  };

  if (done && collapseDone && showCounter) {
    return (
      <Pressable
        onPress={() => onReset(zikr.id)}
        accessibilityHint="اضغط لإعادة العداد"
        style={[styles.collapsed, { flexDirection: rtl.row, backgroundColor: colors.primarySoft }]}
      >
        <Icon name="check-circle" color={colors.primary} />
        <AppText variant="muted" numberOfLines={1} style={{ flex: 1 }}>
          {zikr.label ?? zikr.text ?? zikr.excerpt}
        </AppText>
        <AppText variant="caption" color={colors.primary}>
          تم ✓
        </AppText>
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: done && showCounter ? colors.primary : colors.border },
      ]}
    >
      <View style={[styles.top, { flexDirection: rtl.row }]}>
        <View style={{ flex: 1 }}>
          {zikr.label ? (
            <AppText variant="label" color={colors.gold}>
              {zikr.label}
            </AppText>
          ) : null}
        </View>
        <View style={[styles.badges, { flexDirection: rtl.row }]}>
          {zikr.quran && grade.kind !== 'quran' ? <GradeBadge level="sahih" label="قرآن" icon="book-open-variant" compact /> : null}
          <GradeBadge level={grade.level} label={grade.kind === 'quran' ? grade.label : zikr.quran ? `حديث الفضل: ${grade.label}` : grade.label} compact />
          {grade.disagreement || grade.albaniVaries ? <GradeBadge level="daif" label="اختلاف في التصحيح" icon="scale-balance" compact /> : null}
        </View>
      </View>

      <Pressable onPress={handleTap} accessibilityRole="button" accessibilityLabel="اضغط للعدّ" disabled={!showCounter || done}>
        {zikr.text ? (
          <AppText
            style={{ fontFamily: fonts.zikr, fontSize: zikrSize, lineHeight: zikrLineHeight(zikrSize), marginVertical: 6 }}
            center
          >
            {zikr.text}
          </AppText>
        ) : null}
        {zikr.quran ? <QuranBlock refs={zikr.quran} pre={zikr.pre} /> : null}
      </Pressable>

      {zikr.surahs?.length ? (
        <View style={[styles.surahRow, { flexDirection: rtl.row }]}>
          {zikr.surahs.map((n) => (
            <Pressable
              key={n}
              onPress={() => router.push(`/surah/${n}`)}
              style={[styles.surahBtn, { borderColor: colors.gold, flexDirection: rtl.row }]}
            >
              <Icon name="book-open-page-variant" size={16} color={colors.gold} />
              <AppText variant="caption" color={colors.gold}>
                افتح {refLabel({ s: n })}
              </AppText>
            </Pressable>
          ))}
        </View>
      ) : null}

      {zikr.virtue ? (
        <AppText variant="muted" style={styles.meta}>
          <AppText variant="muted" color={colors.primary} style={{ fontFamily: fonts.uiSemi }}>
            الفضل:{' '}
          </AppText>
          {zikr.virtue}
        </AppText>
      ) : null}
      {zikr.note ? (
        <AppText variant="caption" style={styles.meta}>
          ملاحظة: {zikr.note}
        </AppText>
      ) : null}

      {showCounter ? <ProgressBar value={count / zikr.count} /> : null}

      <View style={[styles.bottom, { flexDirection: rtl.row }]}>
        {showCounter ? (
          <Pressable
            onPress={handleTap}
            onLongPress={() => onReset(zikr.id)}
            accessibilityLabel={`العدد ${count} من ${zikr.count}. اضغط مطولًا لإعادة العداد`}
            style={({ pressed }) => [
              styles.counter,
              { backgroundColor: done ? colors.primary : pressed ? colors.primaryStrong : colors.primarySoft },
            ]}
          >
            {done ? (
              <Icon name="check" color={colors.onPrimary} size={26} />
            ) : (
              <AppText variant="title" color={colors.primary} center>
                {toArabicDigits(zikr.count - count)}
              </AppText>
            )}
          </Pressable>
        ) : (
          <AppText variant="caption">التكرار: {toArabicDigits(zikr.count)}</AppText>
        )}
        <AppText variant="caption" style={{ flex: 1, marginHorizontal: 8 }}>
          {showCounter ? `${toArabicDigits(count)} / ${toArabicDigits(zikr.count)}` : ''}
        </AppText>
        {showCounter && count > 0 ? <IconButton name="restart" label="إعادة العداد" onPress={() => onReset(zikr.id)} size={20} /> : null}
        {audioRefs ? <IconButton name="play-circle-outline" label="استمع بصوت المنشاوي" onPress={play} size={22} /> : null}
        <IconButton name="share-variant" label="مشاركة" onPress={share} size={20} />
        <IconButton name="information-outline" label="درجة الحديث والمصدر" onPress={() => router.push(`/zikr/${zikr.id}`)} size={22} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 8, marginBottom: 12 },
  top: { alignItems: 'flex-start', gap: 8 },
  badges: { gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '75%' },
  meta: { marginTop: 2 },
  bottom: { alignItems: 'center', gap: 2 },
  counter: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  collapsed: { alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, marginBottom: 8 },
  surahRow: { gap: 8, flexWrap: 'wrap' },
  surahBtn: { alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
});
