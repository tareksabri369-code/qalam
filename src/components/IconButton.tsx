import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Icon, type IconName } from './Icon';

interface Props {
  name: IconName | string;
  onPress?: () => void;
  size?: number;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
}

/** Round icon button with an accessibility label (screen readers read the Arabic label). */
export function IconButton({ name, onPress, size = 22, color, filled, disabled, label, style }: Props) {
  const { colors } = useAppTheme();
  const tint = color ?? (filled ? colors.onPrimary : colors.primary);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        { width: size + 20, height: size + 20, borderRadius: (size + 20) / 2 },
        filled && { backgroundColor: colors.primary },
        !filled && pressed && { backgroundColor: colors.primarySoft },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Icon name={name} size={size} color={tint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
