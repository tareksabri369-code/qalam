import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Segmented } from '@/components/Segmented';
import { IconButton } from '@/components/IconButton';
import { QuranText } from '@/components/QuranText';
import { Icon } from '@/components/Icon';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts, zikrLineHeight } from '@/theme/typography';
import { useSettings, type ThemeMode } from '@/store/settings';
import { useDownloads } from '@/store/downloads';
import { useGradeCache } from '@/store/gradeCache';
import { EDITIONS, type EditionId } from '@/lib/audio/editions';
import { deleteAll, deleteSurah, offlineSupported, storageUsed } from '@/lib/audio/offline';
import { remindersNote, syncReminders } from '@/lib/notifications';
import { formatTime, toArabicDigits } from '@/lib/date';
import { snippet, surahMeta } from '@/lib/quran';
import { gradesVerifiedAt } from '@/lib/azkar';

function Section({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.sectionHead, { flexDirection: rtl.row }]}>
        <Icon name={icon} color={colors.primary} />
        <AppText variant="title">{title}</AppText>
      </View>
      {children}
    </View>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.toggle, { flexDirection: rtl.row }]}>
      <View style={{ flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        {hint ? <AppText variant="caption">{hint}</AppText> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
        thumbColor={colors.surface}
        accessibilityLabel={label}
      />
    </View>
  );
}

/** "+/- 15 minutes" time stepper (no extra native date-picker dependency). */
function TimeStepper({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  const shift = (delta: number) => {
    const total = (((hour * 60 + minute + delta) % 1440) + 1440) % 1440;
    onChange(Math.floor(total / 60), total % 60);
  };
  return (
    <View style={[styles.stepper, { flexDirection: rtl.row }]}>
      <IconButton name="plus" label="بعد ربع ساعة" onPress={() => shift(15)} />
      <AppText variant="title" style={{ minWidth: 92 }} center>
        {formatTime(hour, minute)}
      </AppText>
      <IconButton name="minus" label="قبل ربع ساعة" onPress={() => shift(-15)} />
    </View>
  );
}

const fmtMB = (bytes: number) => `${toArabicDigits((bytes / 1024 / 1024).toFixed(1))} م.ب`;

export default function SettingsScreen() {
  const { colors, zikrSize } = useAppTheme();
  const s = useSettings();
  const done = useDownloads((d) => d.done);
  const unmark = useDownloads((d) => d.unmark);
  const clearGrades = useGradeCache((g) => g.clear);
  const [used, setUsed] = useState(0);
  const [reminderError, setReminderError] = useState(false);

  const refreshUsage = useCallback(() => {
    storageUsed().then(setUsed).catch(() => {});
  }, []);
  useEffect(refreshUsage, [refreshUsage, done]);

  const updateReminder = async (kind: 'morning' | 'evening', patch: Partial<typeof s.reminders.morning>) => {
    s.setReminder(kind, patch);
    const next = { ...s.reminders, [kind]: { ...s.reminders[kind], ...patch } };
    const ok = await syncReminders(next).catch(() => false);
    setReminderError(!ok);
  };

  return (
    <Screen>
      <AppText variant="heading" style={{ marginBottom: 8 }}>
        الإعدادات
      </AppText>

      <Section title="المظهر" icon="theme-light-dark">
        <Segmented<ThemeMode>
          value={s.themeMode}
          onChange={(v) => s.set({ themeMode: v })}
          options={[
            { value: 'system', label: 'تلقائي' },
            { value: 'light', label: 'فاتح' },
            { value: 'dark', label: 'داكن (ليلي)' },
          ]}
        />
      </Section>

      <Section title="حجم الخط" icon="format-size">
        <View style={[styles.toggle, { flexDirection: rtl.row }]}>
          <AppText variant="label" style={{ flex: 1 }}>
            نص الأذكار
          </AppText>
          <IconButton name="minus" label="تصغير" onPress={() => s.set({ zikrFontScale: Math.max(0.8, +(s.zikrFontScale - 0.1).toFixed(2)) })} />
          <AppText variant="label">{toArabicDigits(Math.round(s.zikrFontScale * 100))}٪</AppText>
          <IconButton name="plus" label="تكبير" onPress={() => s.set({ zikrFontScale: Math.min(1.6, +(s.zikrFontScale + 0.1).toFixed(2)) })} />
        </View>
        <AppText center style={{ fontFamily: fonts.zikr, fontSize: zikrSize, lineHeight: zikrLineHeight(zikrSize) }}>
          سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
        </AppText>
        <View style={[styles.toggle, { flexDirection: rtl.row }]}>
          <AppText variant="label" style={{ flex: 1 }}>
            خط المصحف (العثماني)
          </AppText>
          <IconButton name="minus" label="تصغير" onPress={() => s.set({ quranFontSize: Math.max(20, s.quranFontSize - 2) })} />
          <AppText variant="label">{toArabicDigits(s.quranFontSize)}</AppText>
          <IconButton name="plus" label="تكبير" onPress={() => s.set({ quranFontSize: Math.min(48, s.quranFontSize + 2) })} />
        </View>
        <View style={[styles.preview, { backgroundColor: colors.quranPaper }]}>
          <QuranText verses={[{ s: 2, a: 255, text: snippet(2, 255) ?? '' }]} size={s.quranFontSize} />
        </View>
      </Section>

      <Section title="العداد" icon="counter">
        <Toggle label="إظهار العداد" hint="أخفِه لوضع القراءة فقط" value={s.showCounter} onChange={(v) => s.set({ showCounter: v })} />
        <Toggle label="اهتزاز خفيف عند اللمس" value={s.haptics} onChange={(v) => s.set({ haptics: v })} />
        <Toggle label="طيّ الذكر بعد إتمامه" value={s.collapseDone} onChange={(v) => s.set({ collapseDone: v })} />
        <Pressable onPress={() => router.push('/tasbeeh')} style={[styles.link, { flexDirection: rtl.row }]}>
          <Icon name="circle-slice-8" color={colors.gold} />
          <AppText variant="label" style={{ flex: 1 }}>
            فتح السبحة الإلكترونية
          </AppText>
          <Icon name={rtl.forwardIcon} color={colors.textMuted} />
        </Pressable>
      </Section>

      <Section title="التذكير بالأذكار" icon="bell-ring-outline">
        {(['morning', 'evening'] as const).map((kind) => (
          <View key={kind} style={{ gap: 4 }}>
            <Toggle
              label={kind === 'morning' ? 'تذكير أذكار الصباح' : 'تذكير أذكار المساء'}
              value={s.reminders[kind].enabled}
              onChange={(v) => updateReminder(kind, { enabled: v })}
            />
            {s.reminders[kind].enabled ? (
              <TimeStepper
                hour={s.reminders[kind].hour}
                minute={s.reminders[kind].minute}
                onChange={(hour, minute) => updateReminder(kind, { hour, minute })}
              />
            ) : null}
          </View>
        ))}
        {reminderError ? (
          <AppText variant="caption" color={colors.danger}>
            لم يُسمح بالإشعارات. فعّلها من إعدادات الجهاز ثم أعد المحاولة.
          </AppText>
        ) : null}
        {remindersNote ? <AppText variant="caption">{remindersNote}</AppText> : null}
      </Section>

      <Section title="تلاوة الشيخ المنشاوي" icon="account-voice">
        <Segmented<EditionId>
          value={s.edition}
          onChange={(v) => s.set({ edition: v })}
          options={[
            { value: 'minshawi_teacher', label: 'المعلّم (مع الأطفال)' },
            { value: 'minshawi_murattal', label: 'المرتّل' },
          ]}
        />
        <AppText variant="caption">{EDITIONS[s.edition].credit}</AppText>
        {EDITIONS[s.edition].hasTimings ? (
          <Toggle
            label="تخطّي ترديد الأطفال"
            hint="يعتمد على توقيتات دقيقة بالملي ثانية لكل مقطع"
            value={s.skipChildren}
            onChange={(v) => s.set({ skipChildren: v })}
          />
        ) : null}
      </Section>

      <Section title="الاستماع دون إنترنت" icon="cloud-download-outline">
        {offlineSupported ? (
          <>
            <AppText variant="muted">المساحة المستخدمة: {fmtMB(used)}</AppText>
            {(Object.keys(EDITIONS) as EditionId[]).map((ed) =>
              (done[ed] ?? []).length ? (
                <View key={ed} style={{ gap: 6 }}>
                  <AppText variant="label">{EDITIONS[ed].short}</AppText>
                  {(done[ed] ?? []).map((n) => (
                    <View key={n} style={[styles.toggle, { flexDirection: rtl.row }]}>
                      <AppText style={{ flex: 1 }}>سورة {surahMeta(n).name}</AppText>
                      <IconButton
                        name="delete-outline"
                        label="حذف"
                        color={colors.danger}
                        onPress={async () => {
                          await deleteSurah(ed, n);
                          unmark(ed, n);
                          refreshUsage();
                        }}
                      />
                    </View>
                  ))}
                </View>
              ) : null,
            )}
            <AppText variant="caption">لتحميل سورة: افتحها من تبويب «المصحف» واضغط «تحميل للاستماع دون إنترنت».</AppText>
            <Pressable
              onPress={async () => {
                await deleteAll();
                (Object.keys(EDITIONS) as EditionId[]).forEach((ed) => (done[ed] ?? []).forEach((n) => unmark(ed, n)));
                refreshUsage();
              }}
              style={[styles.link, { flexDirection: rtl.row }]}
            >
              <Icon name="delete-sweep-outline" color={colors.danger} />
              <AppText variant="label" color={colors.danger}>
                حذف كل التلاوات المحمّلة
              </AppText>
            </Pressable>
          </>
        ) : (
          <AppText variant="caption">هذا المتصفح لا يدعم التخزين دون إنترنت.</AppText>
        )}
      </Section>

      <Section title="المصادر والتراخيص" icon="information-outline">
        <AppText variant="caption">• نصوص الأذكار: nawafalqari/ayah (islambook.com) و«حصن المسلم»، مع مراجعة التشكيل.</AppText>
        <AppText variant="caption">
          • أحكام الأحاديث: «الدرر السنية» dorar.net (تحقق بتاريخ {gradesVerifiedAt}) وتخريج «حصن المسلم».
        </AppText>
        <AppText variant="caption">
          • نص المصحف وخط «حفص العثماني» v18: مجمع الملك فهد لطباعة المصحف الشريف — الخط مجاني للاستخدام والنسخ والتوزيع دون تعديل.
        </AppText>
        <AppText variant="caption">• تلاوة المنشاوي (المعلّم): github.com/kamalyaser31/minshawi — رخصة MIT. المرتّل: everyayah.com.</AppText>
        <AppText variant="caption">• خطوط الواجهة: Cairo و Amiri (رخصة SIL OFL).</AppText>
        <Pressable onPress={() => Linking.openURL('https://dorar.net')} style={[styles.link, { flexDirection: rtl.row }]}>
          <Icon name="open-in-new" color={colors.primary} size={18} />
          <AppText variant="label" color={colors.primary}>
            الدرر السنية
          </AppText>
        </Pressable>
        <Pressable onPress={clearGrades} style={[styles.link, { flexDirection: rtl.row }]}>
          <Icon name="broom" color={colors.textMuted} size={18} />
          <AppText variant="label" color={colors.textMuted}>
            مسح نتائج البحث المباشر المخزّنة
          </AppText>
        </Pressable>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10, marginBottom: 12 },
  sectionHead: { alignItems: 'center', gap: 8 },
  toggle: { alignItems: 'center', gap: 8 },
  stepper: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  preview: { borderRadius: 12, padding: 10 },
  link: { alignItems: 'center', gap: 8, paddingVertical: 4 },
});
