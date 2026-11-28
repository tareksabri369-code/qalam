import { Pressable, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { selectFeedback } from '@/lib/haptics';
import { AppText } from './AppText';

interface Props<T extends string | number> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string | number>({ value, options, onChange }: Props<T>) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.wrap, { flexDirection: rtl.row, backgroundColor: colors.surfaceAlt }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              selectFeedback();
              onChange(o.value);
            }}
            style={[styles.item, active && { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <AppText variant="muted" center color={active ? colors.primary : colors.textMuted} style={{ fontFamily: 'Cairo_600SemiBold' }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 12, padding: 3, gap: 3 },
  item: { flex: 1, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
});
