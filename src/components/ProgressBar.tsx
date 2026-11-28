import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';

interface Props {
  /** 0..1 */
  value: number;
  height?: number;
  color?: string;
  track?: string;
}

/** Animated progress bar that fills from the right (RTL). */
export function ProgressBar({ value, height = 6, color, track }: Props) {
  const { colors } = useAppTheme();
  // useState (not useRef) so the Animated.Value can be read during render.
  const [anim] = useState(() => new Animated.Value(Math.max(0, Math.min(1, value))));

  useEffect(() => {
    Animated.timing(anim, { toValue: Math.max(0, Math.min(1, value)), duration: 280, useNativeDriver: false }).start();
  }, [value, anim]);

  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={[styles.track, { height, borderRadius: height, backgroundColor: track ?? colors.surfaceAlt, flexDirection: rtl.row }]}
    >
      <Animated.View style={{ width, height, borderRadius: height, backgroundColor: color ?? colors.primary }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
});
