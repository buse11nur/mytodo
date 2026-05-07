import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type AppLanguage = 'tr' | 'en';
export type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsState {
  language: AppLanguage;
  themeMode: ThemeMode;
  setLanguage: (language: AppLanguage) => void;
  setThemeMode: (themeMode: ThemeMode) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'tr',
      themeMode: 'system',
      setLanguage: (language) => set({ language }),
      setThemeMode: (themeMode) => set({ themeMode }),
    }),
    {
      name: 'app-settings',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persistedState) => {
        const state = persistedState as Partial<SettingsState> | null;
        return {
          language: state?.language === 'en' ? 'en' : 'tr',
          themeMode:
            state?.themeMode === 'light' || state?.themeMode === 'dark' || state?.themeMode === 'system'
              ? state.themeMode
              : 'system',
        };
      },
    }
  )
);
