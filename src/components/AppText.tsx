import { Text, type TextProps, type TextStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, sizes } from '@/theme/typography';
import { rtl } from '@/theme/rtl';

type Variant = 'body' | 'title' | 'heading' | 'caption' | 'label' | 'muted';

const VARIANTS: Record<Variant, TextStyle> = {
  heading: { fontFamily: fonts.uiBold, fontSize: sizes.xxl, lineHeight: 42 },
  title: { fontFamily: fonts.uiBold, fontSize: sizes.lg, lineHeight: 30 },
  label: { fontFamily: fonts.uiSemi, fontSize: sizes.md, lineHeight: 26 },
  body: { fontFamily: fonts.ui, fontSize: sizes.md, lineHeight: 26 },
  muted: { fontFamily: fonts.ui, fontSize: sizes.sm, lineHeight: 22 },
  caption: { fontFamily: fonts.ui, fontSize: sizes.xs, lineHeight: 19 },
};

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  center?: boolean;
}

/**
 * Cairo's glyph box (ascender + descender) is 1.874 × the font size. Multi-line text can use a
 * tighter line-height because nothing is clipped, but a single-line Text (numberOfLines={1})
 * hides its overflow, so its line box must hold the whole glyph box or the parts of the letters
 * below the line (ر، ي، إ) are cut off.
 */
const SINGLE_LINE_FACTOR = 1.9;

/** UI text in the Cairo font, right-aligned for Arabic. */
export function AppText({ variant = 'body', color, center, style, numberOfLines, ...rest }: AppTextProps) {
  const { colors } = useAppTheme();
  const tint = color ?? (variant === 'muted' || variant === 'caption' ? colors.textMuted : colors.text);
  const base = VARIANTS[variant];
  const singleLine =
    numberOfLines === 1 ? { lineHeight: Math.max(base.lineHeight ?? 0, Math.ceil((base.fontSize ?? 16) * SINGLE_LINE_FACTOR)) } : null;
  return (
    <Text
      {...rest}
      numberOfLines={numberOfLines}
      style={[base, singleLine, { color: tint, textAlign: center ? 'center' : rtl.textStart, writingDirection: 'rtl' }, style]}
    />
  );
}
