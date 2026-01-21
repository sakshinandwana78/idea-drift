import React, { ReactNode, createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeName = 'light' | 'dark';

export type Theme = {
  name: ThemeName;
  colors: {
    primary: string;
    primarySoft: string;
    background: string;
    surface: string;
    surfaceAlt: string;
    card: string;
    cardHighlighted: string;
    textPrimary: string;
    textSecondary: string;
    borderSubtle: string;
    accent: string;
    accentSoft: string;
    tagBackground: string;
    tagText: string;
    fabShadow: string;
    backdrop: string;
    danger: string;
  };
  typography: {
    headingSize: number;
    headingWeight: '700' | '600' | '500';
    bodySize: number;
    bodyWeight: '600' | '500' | '400';
    captionSize: number;
    captionWeight: '600' | '500' | '400';
  };
};

type ThemeContextValue = {
  theme: Theme;
  themeName: ThemeName;
  isDark: boolean;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const lightTheme: Theme = {
  name: 'light',
  colors: {
    primary: '#1F628E',
    primarySoft: '#D6E6F1',
    background: '#f3f5ff',
    surface: '#FFFFFF',
    surfaceAlt: '#EAF2F8',
    card: '#FFFFFF',
    cardHighlighted: '#E7F0F9',
    textPrimary: '#0F1B27',
    textSecondary: '#5C758B',
    borderSubtle: '#D6E1EA',
    accent: '#20B2AA',
    accentSoft: '#73D5CF',
    tagBackground: '#D6E6F1',
    tagText: '#1F628E',
    fabShadow: 'rgba(31, 98, 142, 0.35)',
    backdrop: 'rgba(9, 15, 20, 0.35)',
    danger: '#E35C7A',
  },
  typography: {
    headingSize: 22,
    headingWeight: '700',
    bodySize: 16,
    bodyWeight: '500',
    captionSize: 12,
    captionWeight: '500',
  },
};

const darkTheme: Theme = {
  name: 'dark',
  colors: {
    primary: '#4FA3D8',
    primarySoft: '#244B67',
    background: '#0B1218',
    surface: '#111A22',
    surfaceAlt: '#14202A',
    card: '#16232E',
    cardHighlighted: '#1A2A36',
    textPrimary: '#EAF2F8',
    textSecondary: '#9CB3C7',
    borderSubtle: '#2A3A47',
    accent: '#20B2AA',
    accentSoft: '#2C8F89',
    tagBackground: '#1F3A52',
    tagText: '#B7DAF2',
    fabShadow: 'rgba(0, 0, 0, 0.7)',
    backdrop: 'rgba(9, 15, 20, 0.6)',
    danger: '#FF6B91',
  },
  typography: {
    headingSize: 22,
    headingWeight: '700',
    bodySize: 16,
    bodyWeight: '500',
    captionSize: 12,
    captionWeight: '500',
  },
};

type ThemeProviderProps = {
  children: ReactNode;
};

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const systemScheme = useColorScheme();
  const [themeName, setThemeName] = useState<ThemeName>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: themeName === 'dark' ? darkTheme : lightTheme,
      themeName,
      isDark: themeName === 'dark',
      toggleTheme: () => {
        setThemeName(current => (current === 'dark' ? 'light' : 'dark'));
      },
    }),
    [themeName]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
