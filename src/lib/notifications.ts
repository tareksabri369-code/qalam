/**
 * Morning/evening reminders — native implementation (Android & iOS).
 * Local notifications work in Expo Go and in development/production builds.
 * (Only *remote push* is unavailable in Expo Go on Android since SDK 53.)
 *
 * On Android 12+ the OS may deliver repeating notifications a few minutes late unless the app
 * holds SCHEDULE_EXACT_ALARM; for azkar reminders "best effort" timing is fine, so we don't
 * request that special permission.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import type { ReminderSetting } from '@/store/settings';

const CHANNEL_ID = 'azkar-reminders';
const IDS = { morning: 'azkar-morning', evening: 'azkar-evening' } as const;

const CONTENT = {
  morning: { title: 'أذكار الصباح ☀️', body: 'حان وقت أذكار الصباح — حصّن يومك بذكر الله.', url: '/category/morning' },
  evening: { title: 'أذكار المساء 🌙', body: 'حان وقت أذكار المساء — لا تنسَ وِردك.', url: '/category/evening' },
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const remindersSupported = true;
export const remindersNote = '';

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'تذكير الأذكار',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Re-create the two daily notifications from the saved settings. */
export async function syncReminders(reminders: Record<'morning' | 'evening', ReminderSetting>): Promise<boolean> {
  const anyEnabled = reminders.morning.enabled || reminders.evening.enabled;
  if (anyEnabled && !(await ensurePermission())) return false;
  for (const kind of ['morning', 'evening'] as const) {
    await Notifications.cancelScheduledNotificationAsync(IDS[kind]).catch(() => {});
    const r = reminders[kind];
    if (!r.enabled) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: IDS[kind],
      content: { title: CONTENT[kind].title, body: CONTENT[kind].body, data: { url: CONTENT[kind].url } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: r.hour,
        minute: r.minute,
        channelId: CHANNEL_ID,
      },
    });
  }
  return true;
}

/** Open the right azkar screen when the user taps a reminder. */
export function useReminderNavigation() {
  useEffect(() => {
    const open = (n: Notifications.Notification | undefined) => {
      const url = n?.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    };
    Notifications.getLastNotificationResponseAsync().then((r) => r && open(r.notification));
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => sub.remove();
  }, []);
}
