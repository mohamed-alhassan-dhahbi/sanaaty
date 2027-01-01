import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { colors as lightColors } from '@/constants/theme';

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  primary: string;
  primaryDark: string;
  violet: string;
  cyan: string;
  black: string;
  white: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}

const DARK_COLORS: ThemePalette = {
  ...lightColors,
  primary: '#66BFD4',
  primaryDark: '#0B0E1A',
  background: '#0B0E1A',
  surface: '#12172A',
  surfaceAlt: '#1B223D',
  text: '#F4F6FB',
  textMuted: '#B4BDD4',
  border: '#293254',
  success: '#4ADE80',
  successSoft: '#132A1F',
  warning: '#FBBF24',
  warningSoft: '#2E2311',
  danger: '#F87171',
  dangerSoft: '#2E1418',
  info: '#66BFD4',
  infoSoft: '#112938',
};

const STORAGE_KEY = 'sanaaty.theme.v1';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemePalette;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  isDark: false,
  colors: lightColors,
  toggleTheme: () => {},
  setTheme: () => {},
});

async function loadThemePreference(): Promise<ThemeMode | null> {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'dark' ? 'dark' : saved === 'light' ? 'light' : null;
    }
    const SecureStore = await import('expo-secure-store');
    const saved = await SecureStore.getItemAsync(STORAGE_KEY);
    return saved === 'dark' ? 'dark' : saved === 'light' ? 'light' : null;
  } catch {
    return null;
  }
}

async function saveThemePreference(mode: ThemeMode): Promise<void> {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, mode);
      return;
    }
    const SecureStore = await import('expo-secure-store');
    await SecureStore.setItemAsync(STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    let active = true;
    void loadThemePreference().then((saved) => {
      if (active && saved) {
        setMode(saved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setTheme = (next: ThemeMode) => {
    setMode(next);
    void saveThemePreference(next);
  };

  const toggleTheme = () => {
    setTheme(mode === 'dark' ? 'light' : 'dark');
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? DARK_COLORS : lightColors,
      toggleTheme,
      setTheme,
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
