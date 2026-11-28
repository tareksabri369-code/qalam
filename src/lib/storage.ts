import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/**
 * One storage adapter for every persisted Zustand store.
 * AsyncStorage is backed by SQLite/files on Android & iOS and by localStorage on web.
 * Large binary data (audio files) never goes here — see src/lib/audio/offline.ts.
 */
export const zustandStorage = createJSONStorage(() => AsyncStorage);
