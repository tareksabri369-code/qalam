import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeProvider';
import { AudioBar } from './AudioBar';

interface Props {
  children: ReactNode;
  header?: ReactNode;
  /** Wrap content in a ScrollView (default true) */
  scroll?: boolean;
  /** Show the mini audio player at the bottom (stack screens; tabs render it in the tab bar) */
  withPlayer?: boolean;
  contentPadding?: number;
  scrollProps?: ScrollViewProps;
}

export function Screen({ children, header, scroll = true, withPlayer, contentPadding = 16, scrollProps }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      {header}
      {scroll ? (
        <ScrollView
          {...scrollProps}
          contentContainerStyle={[{ padding: contentPadding, paddingBottom: 40 + (withPlayer ? insets.bottom : 0) }, scrollProps?.contentContainerStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.root}>{children}</View>
      )}
      {withPlayer ? (
        <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.bg }}>
          <AudioBar />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
