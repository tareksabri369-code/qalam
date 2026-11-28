import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { usePlayer } from '@/lib/audio/player';
import { useSettings } from '@/store/settings';
import { EDITIONS } from '@/lib/audio/editions';
import { surahMeta } from '@/lib/quran';
import { toArabicDigits } from '@/lib/date';
import { rtl } from '@/theme/rtl';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { ProgressBar } from './ProgressBar';

/** Mini player shown above the tab bar / at the bottom of stack screens while a recitation is active. */
export function AudioBar() {
  const { colors } = useAppTheme();
  const p = usePlayer();
  const edition = useSettings((s) => s.edition);
  if (!p.active || !p.queue.length) return null;

  const item = p.queue[p.index];
  const where = item.basmala
    ? `${surahMeta(item.s).name} — البسملة`
    : `${surahMeta(item.s).name}: ${toArabicDigits(item.a)}`;
  const progress = p.duration > 0 ? p.position / p.duration : 0;
  const repeatIcon = p.repeat === 'one' ? 'repeat-once' : p.repeat === 'all' ? 'repeat' : 'repeat-off';

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ProgressBar value={progress} height={3} color={colors.gold} track="transparent" />
      <View style={[styles.row, { flexDirection: rtl.row }]}>
        <View style={styles.info}>
          <AppText variant="label" numberOfLines={1}>
            {p.title}
          </AppText>
          <View style={[styles.meta, { flexDirection: rtl.row }]}>
            <AppText variant="caption" numberOfLines={1}>
              {where} · {EDITIONS[edition].short}
            </AppText>
            {p.speaker ? (
              <View style={[styles.speaker, { backgroundColor: p.speaker === 'teacher' ? colors.primarySoft : colors.goldSoft }]}>
                <AppText variant="caption" color={p.speaker === 'teacher' ? colors.primary : colors.gold}>
                  {p.speaker === 'teacher' ? 'الشيخ يقرأ' : 'الأطفال يرددون'}
                </AppText>
              </View>
            ) : null}
          </View>
          {p.error ? (
            <AppText variant="caption" color={colors.danger} numberOfLines={1}>
              تعذّر تشغيل الصوت — تحقق من الاتصال أو حمّل السورة للاستماع دون إنترنت
            </AppText>
          ) : null}
        </View>
        <View style={[styles.controls, { flexDirection: rtl.row }]}>
          <IconButton name="skip-next" label="الآية السابقة" onPress={p.prev} size={22} />
          {p.buffering && !p.playing ? (
            <ActivityIndicator color={colors.primary} style={{ width: 42 }} />
          ) : (
            <IconButton name={p.playing ? 'pause' : 'play'} label={p.playing ? 'إيقاف مؤقت' : 'تشغيل'} onPress={p.toggle} filled size={24} />
          )}
          <IconButton name="skip-previous" label="الآية التالية" onPress={p.next} size={22} />
          <IconButton
            name={repeatIcon}
            label="التكرار"
            size={20}
            color={p.repeat === 'off' ? colors.textMuted : colors.primary}
            onPress={() => p.setRepeat(p.repeat === 'off' ? 'one' : p.repeat === 'one' ? 'all' : 'off')}
          />
          <IconButton name="close" label="إغلاق المشغل" onPress={p.stop} size={20} color={colors.textMuted} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
  info: { flex: 1 },
  meta: { alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  speaker: { borderRadius: 999, paddingHorizontal: 8 },
  controls: { alignItems: 'center' },
});
