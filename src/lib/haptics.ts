import * as Haptics from 'expo-haptics';
import { useSettings } from '@/store/settings';

/**
 * Light vibration on every counter tap, a success pattern when a zikr is completed.
 * expo-haptics uses the Taptic Engine on iOS, the vibrator on Android and
 * navigator.vibrate() on web (Android browsers; iOS Safari ignores it).
 */
const enabled = () => useSettings.getState().haptics;

export const tapFeedback = () => {
  if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
export const doneFeedback = () => {
  if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
export const selectFeedback = () => {
  if (enabled()) Haptics.selectionAsync().catch(() => {});
};
