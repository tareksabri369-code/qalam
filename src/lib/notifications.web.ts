/**
 * Morning/evening reminders — web implementation.
 * expo-notifications does not support the web, and browsers cannot schedule a local
 * notification for a closed tab without a push server. So on the web we use the
 * Notification API with timers: reminders fire only while the app is open (or installed
 * as a PWA and running). The native app uses real scheduled notifications.
 */
import type { ReminderSetting } from '@/store/settings';

export const remindersSupported = typeof window !== 'undefined' && 'Notification' in window;
export const remindersNote = 'على الويب يعمل التذكير فقط والتطبيق مفتوح؛ للتذكير الكامل استخدم تطبيق الموبايل.';

const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};
const CONTENT = {
  morning: { title: 'أذكار الصباح ☀️', body: 'حان وقت أذكار الصباح.' },
  evening: { title: 'أذكار المساء 🌙', body: 'حان وقت أذكار المساء.' },
};

export async function ensurePermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

function msUntil(hour: number, minute: number): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}

export async function syncReminders(reminders: Record<'morning' | 'evening', ReminderSetting>): Promise<boolean> {
  const anyEnabled = reminders.morning.enabled || reminders.evening.enabled;
  if (anyEnabled && !(await ensurePermission())) return false;
  for (const kind of ['morning', 'evening'] as const) {
    clearTimeout(timers[kind]);
    const r = reminders[kind];
    if (!r.enabled) continue;
    const schedule = () => {
      timers[kind] = setTimeout(() => {
        try {
          new Notification(CONTENT[kind].title, { body: CONTENT[kind].body });
        } catch {
          // some mobile browsers only allow notifications from a service worker
        }
        schedule();
      }, msUntil(r.hour, r.minute));
    };
    schedule();
  }
  return true;
}

export function useReminderNavigation() {
  // Nothing to do on the web: web notifications are informational only.
}
