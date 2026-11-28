import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import type { HadithEntry, ScholarId, Zikr } from '@/lib/types';
import { LEVEL_LABEL, type GradeSummary, type RatedRuling } from '@/lib/grades';
import { OTHER_SCHOLARS, PRIMARY_PAIR, SCHOLARS } from '@/lib/scholars';
import { dorarSiteUrl, searchDorar, type DorarResult } from '@/lib/dorar';
import { useGradeCache } from '@/store/gradeCache';
import { toArabicDigits } from '@/lib/date';
import { AppText } from './AppText';
import { GradeBadge } from './GradeBadge';
import { Icon } from './Icon';

interface Props {
  zikr: Zikr;
  entry?: HadithEntry;
  summary: GradeSummary;
}

const VIA_LABEL = { dorar: 'من الدرر السنية', hisn: 'نقلًا عن تخريج حصن المسلم', user: 'أضفته أنت', live: 'بحث مباشر' } as const;

function RulingLine({ r }: { r: RatedRuling }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.ruling, { borderColor: colors.border, opacity: r.retracted ? 0.6 : 1 }]}>
      <View style={[styles.rowWrap, { flexDirection: rtl.row }]}>
        <GradeBadge level={r.level} label={r.text} compact />
        {r.retracted ? <GradeBadge level="unknown" label="تراجع عنه" icon="history" compact /> : null}
        {r.partial ? <GradeBadge level="unknown" label="يخص لفظًا معيّنًا" icon="text-search" compact /> : null}
      </View>
      <AppText variant="caption">
        {r.book} ({toArabicDigits(r.ref)}) — {VIA_LABEL[r.via]}
      </AppText>
      {r.note ? <AppText variant="caption" color={colors.textMuted}>{r.note}</AppText> : null}
    </View>
  );
}

function ScholarColumn({ id, summary, live }: { id: ScholarId; summary: GradeSummary; live?: DorarResult }) {
  const { colors } = useAppTheme();
  const view = summary.byScholar[id];
  return (
    <View style={[styles.column, { backgroundColor: colors.surfaceAlt }]}>
      <AppText variant="label" center>
        {SCHOLARS[id].name}
      </AppText>
      {view?.primary ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <GradeBadge level={view.primary.level} label={LEVEL_LABEL[view.primary.level]} />
          </View>
          <AppText variant="caption" center>
            «{view.primary.text}»
          </AppText>
          <AppText variant="caption" center>
            {view.primary.book} ({toArabicDigits(view.primary.ref)})
          </AppText>
        </>
      ) : live ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <GradeBadge level={live.level} label={LEVEL_LABEL[live.level]} />
          </View>
          <AppText variant="caption" center>
            «{live.grade}» — {live.book} ({toArabicDigits(live.ref)})
          </AppText>
          <AppText variant="caption" center color={colors.gold}>
            من البحث المباشر — طابِق اللفظ قبل الاعتماد
          </AppText>
        </>
      ) : (
        <AppText variant="caption" center>
          لا يوجد حكم موثّق مُدرَج حتى الآن
        </AppText>
      )}
    </View>
  );
}

export function GradesPanel({ zikr, entry, summary }: Props) {
  const { colors } = useAppTheme();
  const cacheKey = zikr.hadith ?? zikr.id;
  const cached = useGradeCache((s) => s.entries[cacheKey]);
  const save = useGradeCache((s) => s.save);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = entry?.dorar ?? (zikr.text ?? '').replace(/[ً-ٰٟ]/g, '').split(/\s+/).slice(0, 8).join(' ');

  const lookup = async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await searchDorar(query);
      save(cacheKey, query, results);
    } catch {
      setError('تعذّر الاتصال بالدرر السنية. تحقق من الإنترنت أو افتح الموقع مباشرة.');
    } finally {
      setLoading(false);
    }
  };

  const liveHuwayni = cached?.results.find((r) => r.scholar === 'huwayni');
  const primaries = (Object.keys(summary.byScholar) as ScholarId[])
    .map((id) => ({ id, r: summary.byScholar[id]?.primary }))
    .filter((x): x is { id: ScholarId; r: RatedRuling } => !!x.r);

  return (
    <View style={{ gap: 12 }}>
      {entry?.sahihayn ? (
        <View style={[styles.notice, { backgroundColor: colors.primarySoft, flexDirection: rtl.row }]}>
          <Icon name="check-decagram" color={colors.grade.sahih} />
          <AppText variant="muted" style={{ flex: 1 }}>
            الحديث في {entry.sahihayn === 'both' ? 'الصحيحين' : entry.sahihayn === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم'}، وأحاديث
            الصحيحين متلقّاة بالقبول عند أهل العلم؛ لذلك لم نُدرج له أحكامًا تفصيلية.
          </AppText>
        </View>
      ) : null}

      <AppText variant="title">مقارنة: الألباني والحويني</AppText>
      <View style={[styles.columns, { flexDirection: rtl.row }]}>
        {PRIMARY_PAIR.map((id) => (
          <ScholarColumn key={id} id={id} summary={summary} live={id === 'huwayni' ? liveHuwayni : undefined} />
        ))}
      </View>

      {summary.disagreement || summary.levelDifference ? (
        <View style={[styles.notice, { backgroundColor: colors.goldSoft }]}>
          <View style={[styles.rowWrap, { flexDirection: rtl.row }]}>
            <Icon name="scale-balance" color={colors.gold} />
            <AppText variant="label" color={colors.text}>
              {summary.disagreement ? 'اختلاف في التصحيح' : 'تفاوت في الدرجة'}
            </AppText>
          </View>
          <AppText variant="muted" color={colors.text} style={{ fontFamily: fonts.uiSemi }}>
            {primaries.map((p) => `${SCHOLARS[p.id].name}: ${LEVEL_LABEL[p.r.level]}`).join('  |  ')}
          </AppText>
          <AppText variant="caption" color={colors.text}>
            هذا اختلاف اجتهادي بين أهل العلم في الحكم على الإسناد، وليس خطأً في التطبيق.
          </AppText>
        </View>
      ) : null}

      {summary.albaniVaries ? (
        <View style={[styles.notice, { backgroundColor: colors.surfaceAlt }]}>
          <AppText variant="label">تعدّد حكم الألباني في كتبه</AppText>
          <AppText variant="caption">
            للشيخ الألباني في هذا الحديث حكمان مختلفان في كتابين مختلفين (وقد يكون آخرهما هو المعتمد عنده). التفاصيل بالأسفل.
          </AppText>
        </View>
      ) : null}

      {(Object.keys(summary.byScholar) as ScholarId[]).map((id) => {
        const view = summary.byScholar[id];
        if (!view?.all.length) return null;
        return (
          <View key={id} style={{ gap: 6 }}>
            <AppText variant="label" color={colors.primary}>
              كل أحكام {SCHOLARS[id].full}
            </AppText>
            {view.all.map((r, i) => (
              <RulingLine key={`${id}-${i}`} r={r} />
            ))}
          </View>
        );
      })}

      {!summary.byScholar.huwayni ? (
        <AppText variant="caption">
          لم نعثر على حكم موثّق للشيخ الحويني على هذا الحديث في مصدر يمكن التحقق منه. موقع الدرر يدرجه في قائمة المحدثين
          (رقم {toArabicDigits(SCHOLARS.huwayni.dorarId)}) لكن البحث لم يُرجع له أحكامًا حتى الآن؛ زر التحقق بالأسفل يبحث فيه
          تلقائيًا، فإذا أُضيفت أحكامه ستظهر هنا.
        </AppText>
      ) : null}

      <View style={[styles.liveBox, { borderColor: colors.border }]}>
        <AppText variant="title">التحقق المباشر من الدرر السنية</AppText>
        <AppText variant="caption">
          يبحث في: {[...PRIMARY_PAIR, ...OTHER_SCHOLARS].map((id) => SCHOLARS[id].name).join('، ')} — بعبارة: «{query}»
        </AppText>
        <View style={[styles.rowWrap, { flexDirection: rtl.row }]}>
          <Pressable
            onPress={lookup}
            disabled={loading}
            style={({ pressed }) => [styles.btn, { backgroundColor: pressed ? colors.primaryStrong : colors.primary }]}
          >
            {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Icon name="cloud-search-outline" color={colors.onPrimary} />}
            <AppText variant="label" color={colors.onPrimary}>
              {cached ? 'تحديث البحث' : 'ابحث الآن'}
            </AppText>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(dorarSiteUrl(query))} style={[styles.btnOutline, { borderColor: colors.primary }]}>
            <Icon name="open-in-new" color={colors.primary} size={18} />
            <AppText variant="label" color={colors.primary}>
              افتح في dorar.net
            </AppText>
          </Pressable>
        </View>
        {error ? <AppText variant="caption" color={colors.danger}>{error}</AppText> : null}
        {cached ? (
          <View style={{ gap: 8 }}>
            <AppText variant="caption">
              آخر بحث: {new Date(cached.at).toLocaleString('ar-EG')} — {toArabicDigits(cached.results.length)} نتيجة. نتائج البحث النصي قد
              تشمل أحاديث مشابهة، فقارن نص الحديث قبل الاعتماد.
            </AppText>
            {cached.results.slice(0, 12).map((r, i) => (
              <View key={i} style={[styles.ruling, { borderColor: colors.border }]}>
                <View style={[styles.rowWrap, { flexDirection: rtl.row }]}>
                  <AppText variant="label">{r.mohaddith}</AppText>
                  <GradeBadge level={r.level} label={r.grade} compact />
                </View>
                <AppText variant="caption" numberOfLines={3}>
                  {r.hadith}
                </AppText>
                <AppText variant="caption">
                  {r.book} ({toArabicDigits(r.ref)}) — الراوي: {r.rawi}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { gap: 10 },
  column: { flex: 1, borderRadius: 14, padding: 12, gap: 6, minHeight: 120 },
  notice: { borderRadius: 14, padding: 12, gap: 6 },
  rowWrap: { alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  ruling: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 4 },
  liveBox: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  btnOutline: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
});
