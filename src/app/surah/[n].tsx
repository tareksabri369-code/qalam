import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '@/components/Header';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { QuranText, type Verse } from '@/components/QuranText';
import { AudioBar } from '@/components/AudioBar';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { fonts } from '@/theme/typography';
import { BASMALA, loadSurah, needsBasmala, stripAyahNumber, surahMeta, type VerseRow } from '@/lib/quran';
import { queueForSurah, usePlayer } from '@/lib/audio/player';
import { EDITIONS } from '@/lib/audio/editions';
import { deleteSurah, downloadSurah, offlineSupported } from '@/lib/audio/offline';
import { getTimings } from '@/lib/audio/timings';
import { toArabicDigits } from '@/lib/date';
import { useDownloads } from '@/store/downloads';
import { useSettings } from '@/store/settings';

interface PageBlock {
  page: number;
  juz: number;
  verses: Verse[];
}

/** Mushaf reader: one block per Madinah-Mushaf page, Uthmanic font, tap an ayah to hear al-Minshawi. */
export default function SurahScreen() {
  const params = useLocalSearchParams<{ n: string }>();
  const n = Math.min(114, Math.max(1, Number(params.n) || 1));
  const meta = surahMeta(n);
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  // Keyed by surah number so a stale surah is never shown while the next one loads.
  const [loaded, setLoaded] = useState<{ n: number; rows: VerseRow[] } | null>(null);
  const rows = loaded?.n === n ? loaded.rows : null;
  const [dlError, setDlError] = useState<string | null>(null);
  const listRef = useRef<FlatList<PageBlock>>(null);
  const lastPage = useRef(-1);
  const abortRef = useRef<AbortController | null>(null);

  const edition = useSettings((s) => s.edition);
  const quranFontSize = useSettings((s) => s.quranFontSize);
  const setSettings = useSettings((s) => s.set);
  const progressKey = `${edition}:${n}`;
  const isDone = useDownloads((s) => (s.done[edition] ?? []).includes(n));
  const dlProgress = useDownloads((s) => s.progress[progressKey]);
  const { markDone, unmark, setProgress } = useDownloads.getState();

  const current = usePlayer((s) => (s.active ? s.queue[s.index] : undefined));
  const playing = usePlayer((s) => s.playing);
  const activeKey = current && current.s === n && !current.basmala ? `${n}:${current.a}` : undefined;

  useEffect(() => {
    let alive = true;
    loadSurah(n).then((r) => alive && setLoaded({ n, rows: r }));
    return () => {
      alive = false;
    };
  }, [n]);

  const pages = useMemo<PageBlock[]>(() => {
    if (!rows) return [];
    const out: PageBlock[] = [];
    for (const [a, text, page, juz] of rows) {
      let block = out[out.length - 1];
      if (!block || block.page !== page) {
        block = { page, juz, verses: [] };
        out.push(block);
      }
      block.verses.push({ s: n, a, text });
    }
    return out;
  }, [rows, n]);

  // Follow the recitation: scroll to the page of the ayah being recited.
  useEffect(() => {
    if (!activeKey) return;
    const idx = pages.findIndex((p) => p.verses.some((v) => `${v.s}:${v.a}` === activeKey));
    if (idx >= 0 && idx !== lastPage.current) {
      lastPage.current = idx;
      listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0 });
    }
  }, [activeKey, pages]);

  const playFrom = (ayah: number) => usePlayer.getState().playQueue(queueForSurah(n, ayah), `سورة ${meta.name}`);
  const isThisSurahActive = current?.s === n;

  const download = async () => {
    setDlError(null);
    abortRef.current = new AbortController();
    setProgress(progressKey, 0);
    try {
      await downloadSurah(edition, n, (p) => setProgress(progressKey, p), abortRef.current.signal);
      if (EDITIONS[edition].hasTimings) await getTimings(n); // cache teacher/children timings too
      markDone(edition, n);
    } catch {
      setDlError(
        abortRef.current?.signal.aborted
          ? 'تم إلغاء التحميل.'
          : 'تعذّر التحميل. تحقق من الاتصال — وعلى الويب قد يمنع المصدر التخزين (CORS) فيظل الاستماع متاحًا بالبث فقط.',
      );
    } finally {
      setProgress(progressKey, null);
    }
  };
  const remove = async () => {
    await deleteSurah(edition, n);
    unmark(edition, n);
  };

  const shareAyah = (v: Verse) =>
    Share.share({ message: `${stripAyahNumber(v.text)}\n﴿${meta.name}: ${toArabicDigits(v.a)}﴾` }).catch(() => {});

  const sizeBtns = (
    <>
      <IconButton name="format-font-size-decrease" label="تصغير الخط" onPress={() => setSettings({ quranFontSize: Math.max(20, quranFontSize - 2) })} />
      <IconButton name="format-font-size-increase" label="تكبير الخط" onPress={() => setSettings({ quranFontSize: Math.min(48, quranFontSize + 2) })} />
    </>
  );

  const intro = (
    <View style={[styles.intro, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.frame, { borderColor: colors.gold }]}>
        <AppText center style={{ fontFamily: fonts.quran, fontSize: 30, lineHeight: 58, color: colors.quranInk }}>
          سورة {meta.name}
        </AppText>
      </View>
      <AppText variant="caption" center>
        {toArabicDigits(meta.ayahs)} آية • تبدأ من الجزء {toArabicDigits(meta.juz)} صفحة {toArabicDigits(meta.page)}
      </AppText>
      <View style={[styles.controls, { flexDirection: rtl.row }]}>
        <Pressable
          onPress={() => (isThisSurahActive ? usePlayer.getState().toggle() : playFrom(1))}
          style={({ pressed }) => [styles.mainBtn, { flexDirection: rtl.row, backgroundColor: pressed ? colors.primaryStrong : colors.primary }]}
        >
          <Icon name={isThisSurahActive && playing ? 'pause' : 'play'} color={colors.onPrimary} />
          <AppText variant="label" color={colors.onPrimary}>
            {isThisSurahActive && playing ? 'إيقاف مؤقت' : 'استمع للسورة'}
          </AppText>
        </Pressable>
        {offlineSupported ? (
          dlProgress != null ? (
            <Pressable onPress={() => abortRef.current?.abort()} style={[styles.ghostBtn, { borderColor: colors.primary, flexDirection: rtl.row }]}>
              <ActivityIndicator color={colors.primary} />
              <AppText variant="label" color={colors.primary}>
                {toArabicDigits(Math.round(dlProgress * 100))}٪ — إلغاء
              </AppText>
            </Pressable>
          ) : isDone ? (
            <Pressable onPress={remove} style={[styles.ghostBtn, { borderColor: colors.primary, flexDirection: rtl.row }]}>
              <Icon name="check-circle" color={colors.primary} size={20} />
              <AppText variant="label" color={colors.primary}>
                محمّلة — حذف
              </AppText>
            </Pressable>
          ) : (
            <Pressable onPress={download} style={[styles.ghostBtn, { borderColor: colors.primary, flexDirection: rtl.row }]}>
              <Icon name="download-outline" color={colors.primary} size={20} />
              <AppText variant="label" color={colors.primary}>
                تحميل للاستماع دون إنترنت
              </AppText>
            </Pressable>
          )
        ) : null}
      </View>
      {dlProgress != null ? <ProgressBar value={dlProgress} /> : null}
      {dlError ? <AppText variant="caption" color={colors.danger}>{dlError}</AppText> : null}
      <AppText variant="caption" center>
        {EDITIONS[edition].title} — اضغط على أي آية لتبدأ التلاوة منها، واضغط مطولًا للمشاركة.
      </AppText>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <Header title={`سورة ${meta.name}`} subtitle={meta.en} actions={sizeBtns} />
      {!rows ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          ref={listRef}
          data={pages}
          keyExtractor={(p) => String(p.page)}
          ListHeaderComponent={intro}
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          initialNumToRender={3}
          windowSize={7}
          onScrollToIndexFailed={(info) =>
            setTimeout(() => listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true }), 120)
          }
          renderItem={({ item, index }) => (
            <View style={[styles.page, { backgroundColor: colors.quranPaper, borderColor: colors.goldSoft }]}>
              {index === 0 && needsBasmala(n) ? <QuranText verses={[{ s: 0, a: 0, text: BASMALA }]} align="center" /> : null}
              <QuranText
                verses={item.verses}
                size={quranFontSize}
                activeKey={activeKey}
                onPressVerse={(v) => playFrom(v.a)}
                onLongPressVerse={shareAyah}
              />
              <View style={[styles.pageFoot, { flexDirection: rtl.row, borderTopColor: colors.goldSoft }]}>
                <AppText variant="caption">الجزء {toArabicDigits(item.juz)}</AppText>
                <AppText variant="caption" color={colors.gold}>
                  صفحة {toArabicDigits(item.page)}
                </AppText>
              </View>
            </View>
          )}
        />
      )}
      <View style={{ paddingBottom: insets.bottom }}>
        <AudioBar />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  intro: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10, marginBottom: 12 },
  frame: { borderWidth: 2, borderRadius: 14, paddingVertical: 2, borderStyle: 'solid' },
  controls: { gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  mainBtn: { alignItems: 'center', gap: 6, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 16 },
  ghostBtn: { alignItems: 'center', gap: 6, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1 },
  page: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, marginBottom: 12 },
  pageFoot: { justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4, marginTop: 4 },
});
