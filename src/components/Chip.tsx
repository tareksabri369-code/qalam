import { Pressable, StyleSheet } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { rtl } from '@/theme/rtl';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface Props {
  label: string;
  icon?: string;
  selected?: boolean;
  onPress?: () => void;
}

export function Chip({ label, icon, selected, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          flexDirection: rtl.row,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primary : pressed ? colors.primarySoft : colors.surface,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? colors.onPrimary : colors.primary} /> : null}
      <AppText variant="muted" color={selected ? colors.onPrimary : colors.text} style={{ fontFamily: 'Cairo_600SemiBold' }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
});
