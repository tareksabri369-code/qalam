import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from '@/lib/storage';
import { DEFAULT_EDITION, type EditionId } from '@/lib/audio/editions';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ReminderSetting {
  enabled: boolean;
  hour: number;
  minute: number;
}

interface SettingsState {
  themeMode: ThemeMode;
  /** Multiplier for the azkar text size (1 = default 22px) */
  zikrFontScale: number;
  /** Uthmanic font size in the Mushaf screen */
  quranFontSize: number;
  /** "إظهار/إخفاء العداد" */
  showCounter: boolean;
  haptics: boolean;
  /** Collapse a zikr card once its count is complete */
  collapseDone: boolean;
  edition: EditionId;
  /** Teacher edition only: jump over the children's repetition */
  skipChildren: boolean;
  reminders: { morning: ReminderSetting; evening: ReminderSetting };

  set: (patch: Partial<Omit<SettingsState, 'set' | 'setReminder'>>) => void;
  setReminder: (kind: 'morning' | 'evening', patch: Partial<ReminderSetting>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      zikrFontScale: 1,
      quranFontSize: 30,
      showCounter: true,
      haptics: true,
      collapseDone: false,
      edition: DEFAULT_EDITION,
      skipChildren: false,
      reminders: {
        morning: { enabled: false, hour: 6, minute: 30 },
        evening: { enabled: false, hour: 17, minute: 0 },
      },
      set: (patch) => set(patch),
      setReminder: (kind, patch) =>
        set((s) => ({ reminders: { ...s.reminders, [kind]: { ...s.reminders[kind], ...patch } } })),
    }),
    { name: 'settings-v1', storage: zustandStorage },
  ),
);
