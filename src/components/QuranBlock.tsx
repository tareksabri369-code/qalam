import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { BASMALA, needsBasmala, refLabel, snippet, surahMeta } from '@/lib/quran';
import type { QuranRef } from '@/lib/types';
import { fonts } from '@/theme/typography';
import { usePlayer } from '@/lib/audio/player';
import { AppText } from './AppText';
import { QuranText, type Verse } from './QuranText';

interface Props {
  refs: QuranRef[];
  pre?: string;
  size?: number;
}

/**
 * Quranic part of a zikr (Ayat al-Kursi, al-Mu'awwidhat, …) in the Uthmanic font.
 * The ayah texts were extracted at build time into quran-snippets.json, so this works offline.
 */
export function QuranBlock({ refs, pre, size }: Props) {
  const { colors, zikrSize } = useAppTheme();
  const current = usePlayer((s) => (s.active ? s.queue[s.index] : undefined));
  const activeKey = current && !current.basmala ? `${current.s}:${current.a}` : undefined;
  const fontSize = size ?? Math.round(zikrSize * 1.2);

  return (
    <View style={[styles.box, { backgroundColor: colors.quranPaper, borderColor: colors.goldSoft }]}>
      {pre ? <QuranText verses={[{ s: 0, a: 0, text: pre }]} size={fontSize * 0.8} align="center" /> : null}
      {refs.map((r) => {
        const meta = surahMeta(r.s);
        const from = r.from ?? 1;
        const to = r.to ?? meta.ayahs;
        const verses: Verse[] = [];
        for (let a = from; a <= to; a++) verses.push({ s: r.s, a, text: snippet(r.s, a) ?? '' });
        const wholeSurah = r.from == null;
        return (
          <View key={`${r.s}-${from}`} style={styles.part}>
            {wholeSurah ? (
              <AppText variant="caption" center color={colors.gold} style={{ fontFamily: fonts.uiSemi }}>
                سورة {meta.name}
              </AppText>
            ) : null}
            {wholeSurah && needsBasmala(r.s) ? (
              <QuranText verses={[{ s: 0, a: 0, text: BASMALA }]} size={fontSize * 0.85} align="center" />
            ) : null}
            <QuranText verses={verses} size={fontSize} activeKey={activeKey} />
            {!wholeSurah ? (
              <AppText variant="caption" center style={{ fontFamily: fonts.zikr }}>
                ﴿{refLabel(r)}﴾
              </AppText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 6 },
  part: { gap: 2 },
});
