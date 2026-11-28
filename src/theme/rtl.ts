import { I18nManager, Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * The whole app is Arabic-first.
 *  - Native: app.json forces RTL through the expo-localization plugin (`forcesRTL`), so
 *    I18nManager.isRTL is true and 'row' already starts from the right.
 *  - Web: the root view gets dir="rtl", so CSS flexbox also starts from the right.
 * If for any reason the native layout is still LTR (e.g. an old Expo Go), we fall back to
 * 'row-reverse' + explicit right alignment, so the UI still reads right-to-left.
 */
const nativeRTL = Platform.OS !== 'web' && I18nManager.isRTL;
const isWeb = Platform.OS === 'web';

export const rtl = {
  isRTL: isWeb || nativeRTL,
  row: (isWeb || nativeRTL ? 'row' : 'row-reverse') as ViewStyle['flexDirection'],
  /** Start-aligned text. In native RTL mode React Native already aligns to the right. */
  textStart: (nativeRTL ? undefined : 'right') as TextStyle['textAlign'],
  /** Icon to use for "go forward / open" in an RTL interface. */
  forwardIcon: 'chevron-left' as const,
  backIcon: 'chevron-right' as const,
};
