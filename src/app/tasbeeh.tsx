import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { IconButton } from '@/components/IconButton';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import { TASBEEH_PHRASES, TASBEEH_TARGETS, useTasbeeh } from '@/store/tasbeeh';
import { doneFeedback, tapFeedback } from '@/lib/haptics';
import { toArabicDigits } from '@/lib/date';

const SIZE = 250;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

/** السبحة الإلكترونية: a big tap target with a progress ring and haptic feedback. */
export default function TasbeehScreen() {
  const { colors } = useAppTheme();
  const t = useTasbeeh();
  const ratio = t.target > 0 ? t.count / t.target : 0;

  const onTap = () => {
    const { roundDone } = t.tap();
    if (roundDone) doneFeedback();
    else tapFeedback();
  };

  return (
    <Screen header={<Header title="السبحة الإلكترونية" actions={<IconButton name="restart" label="تصفير" onPress={t.reset} />} />} withPlayer>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { flexDirection: rtl.row }]}>
        {TASBEEH_PHRASES.map((p, i) => (
          <Chip key={p} label={p} selected={t.phrase === i} onPress={() => t.setPhrase(i)} />
        ))}
      </ScrollView>

      <AppText center style={{ fontFamily: fonts.zikr, fontSize: 32, lineHeight: 64, marginTop: 8 }}>
        {TASBEEH_PHRASES[t.phrase]}
      </AppText>

      <View style={styles.center}>
        <Pressable
          onPress={onTap}
          accessibilityRole="button"
          accessibilityLabel={`سبّح. العدد الحالي ${t.count}`}
          style={({ pressed }) => [styles.ringWrap, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.surfaceAlt} strokeWidth={STROKE} fill={colors.surface} />
            {t.target > 0 ? (
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                stroke={colors.primary}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${CIRC} ${CIRC}`}
                strokeDashoffset={CIRC * (1 - ratio)}
                // start at the top and grow counter-clockwise (right-to-left feel)
                transform={`translate(${SIZE} 0) scale(-1 1) rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            ) : null}
          </Svg>
          <View style={styles.ringLabel} pointerEvents="none">
            <AppText style={{ fontFamily: fonts.uiBold, fontSize: 56, lineHeight: 80 }} color={colors.primary} center>
              {toArabicDigits(t.count)}
            </AppText>
            <AppText variant="muted" center>
              {t.target > 0 ? `من ${toArabicDigits(t.target)}` : 'عدّ مفتوح'}
            </AppText>
          </View>
        </Pressable>
        <AppText variant="caption" center>
          اضغط على الدائرة للتسبيح — اهتزاز خفيف مع كل ضغطة، ونمط اهتزاز مختلف عند إتمام الدورة.
        </AppText>
      </View>

      <View style={[styles.targets, { flexDirection: rtl.row }]}>
        {TASBEEH_TARGETS.map((n) => (
          <Chip key={n} label={n === 0 ? '∞' : toArabicDigits(n)} selected={t.target === n} onPress={() => t.setTarget(n)} />
        ))}
      </View>

      <View style={[styles.stats, { flexDirection: rtl.row, backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.stat}>
          <AppText variant="title" center>
            {toArabicDigits(t.rounds)}
          </AppText>
          <AppText variant="caption" center>
            دورات
          </AppText>
        </View>
        <View style={styles.stat}>
          <AppText variant="title" center>
            {toArabicDigits(t.lifetime)}
          </AppText>
          <AppText variant="caption" center>
            إجمالي التسبيح
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingVertical: 4 },
  center: { alignItems: 'center', gap: 10, marginVertical: 12 },
  ringWrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ringLabel: { position: 'absolute', alignItems: 'center' },
  targets: { gap: 8, justifyContent: 'center', marginBottom: 14 },
  stats: { borderRadius: 16, borderWidth: 1, padding: 12 },
  stat: { flex: 1, gap: 2 },
});
