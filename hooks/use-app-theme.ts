import { createAppTheme } from '@/constants/appTheme';
import { ThemeMode, useSettingsStore } from '@/store/useSettingsStore';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

const resolveIsDark = (themeMode: ThemeMode, systemTheme: ReturnType<typeof useColorScheme>) => {
  if (themeMode === 'system') return systemTheme === 'dark';
  return themeMode === 'dark';
};

export const useAppTheme = () => {
  const systemTheme = useColorScheme();
  const { themeMode, setThemeMode } = useSettingsStore();

  const isDark = resolveIsDark(themeMode, systemTheme);
  const theme = useMemo(() => createAppTheme(isDark), [isDark]);

  const toggleThemeMode = () => setThemeMode(isDark ? 'light' : 'dark');

  return { isDark, theme, themeMode, setThemeMode, toggleThemeMode };
};
