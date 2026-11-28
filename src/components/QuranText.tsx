import { memo } from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, quranLineHeight } from '@/theme/typography';

export interface Verse {
  s: number;
  a: number;
  text: string;
}

interface Props {
  verses: Verse[];
  size?: number;
  /** "s:a" of the ayah to highlight (e.g. the one being recited) */
  activeKey?: string;
  onPressVerse?: (v: Verse) => void;
  onLongPressVerse?: (v: Verse) => void;
  align?: TextStyle['textAlign'];
}

/**
 * Renders ayahs with the KFGQPC HAFS Uthmanic Script font.
 *
 * Why one <Text> with nested <Text> children?  Arabic shaping (joining letters, stacking
 * the Uthmani marks, drawing the end-of-ayah ornament around the digits) happens inside a
 * single text run, and nested spans let us highlight/press one ayah without breaking lines.
 */
export const QuranText = memo(function QuranText({ verses, size, activeKey, onPressVerse, onLongPressVerse, align }: Props) {
  const { colors, quranSize } = useAppTheme();
  const fontSize = size ?? quranSize;
  return (
    <Text
      style={[
        styles.base,
        {
          fontSize,
          lineHeight: quranLineHeight(fontSize),
          color: colors.quranInk,
          textAlign: align ?? 'justify',
        },
      ]}
    >
      {verses.map((v) => {
        const key = `${v.s}:${v.a}`;
        const active = key === activeKey;
        return (
          <Text
            key={key}
            onPress={onPressVerse ? () => onPressVerse(v) : undefined}
            onLongPress={onLongPressVerse ? () => onLongPressVerse(v) : undefined}
            style={active ? { backgroundColor: colors.goldSoft, color: colors.quranInk } : undefined}
          >
            {v.text}{' '}
          </Text>
        );
      })}
    </Text>
  );
});

const styles = StyleSheet.create({
  base: {
    fontFamily: fonts.quran,
    writingDirection: 'rtl',
    // Android adds extra top/bottom padding to fonts by default, which clips stacked marks.
    includeFontPadding: false,
  },
});
