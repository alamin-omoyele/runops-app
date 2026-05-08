// FILE: src/context/ThemeContext.js

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

// Light Theme Colors
export const lightColors = {
  // Brand
  primary: '#E8642A',
  primaryLight: '#FFDBCC',
  primaryDark: '#B84A15',

  // Surfaces
  background: '#FFFBF8',
  surface: '#FFFFFF',
  surfaceVariant: '#F6EFE9',
  surfaceElevated: '#FFFFFF',

  // Text
  textPrimary: '#1A1210',
  textSecondary: '#6B5C55',
  textTertiary: '#A89990',
  textOnPrimary: '#FFFFFF',

  // Borders
  outline: '#E8DDD8',
  outlineVariant: '#F0E8E3',

  // Semantic
  success: '#2E7D32',
  successContainer: '#E8F5E9',
  warning: '#E65100',
  warningContainer: '#FFF3E0',
  danger: '#C62828',
  dangerContainer: '#FFEBEE',

  // Stock levels
  stockGood: '#2E7D32',
  stockGoodBg: '#E8F5E9',
  stockWarning: '#F57C00',
  stockWarningBg: '#FFF3E0',
  stockDanger: '#C62828',
  stockDangerBg: '#FFEBEE',

  // Misc
  scrim: 'rgba(26, 18, 16, 0.45)',
  disabled: '#C5B8B2',
  shadow: '#E8642A',
};

// Dark Theme Colors
export const darkColors = {
  // Brand
  primary: '#E8642A',
  primaryLight: '#3D2A1F',
  primaryDark: '#B84A15',

  // Surfaces
  background: '#121212',
  surface: '#1E1E1E',
  surfaceVariant: '#2C2C2C',
  surfaceElevated: '#252525',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#B0B0B0',
  textTertiary: '#808080',
  textOnPrimary: '#FFFFFF',

  // Borders
  outline: '#333333',
  outlineVariant: '#2A2A2A',

  // Semantic
  success: '#4CAF50',
  successContainer: '#1B3A1F',
  warning: '#FF9800',
  warningContainer: '#3D2A1F',
  danger: '#F44336',
  dangerContainer: '#3D1F1F',

  // Stock levels
  stockGood: '#4CAF50',
  stockGoodBg: '#1B3A1F',
  stockWarning: '#FF9800',
  stockWarningBg: '#3D2A1F',
  stockDanger: '#F44336',
  stockDangerBg: '#3D1F1F',

  // Misc
  scrim: 'rgba(0, 0, 0, 0.65)',
  disabled: '#4A4A4A',
  shadow: '#000000',
};

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [colors, setColors] = useState(lightColors);

  useEffect(() => {
    loadThemePreference();
  }, []);

  useEffect(() => {
    setColors(isDarkMode ? darkColors : lightColors);
  }, [isDarkMode]);

  async function loadThemePreference() {
    try {
      const saved = await AsyncStorage.getItem('@theme_mode');
      if (saved !== null) {
        setIsDarkMode(saved === 'dark');
      } else {
        setIsDarkMode(systemScheme === 'dark');
      }
    } catch (error) {
      console.error('Load theme error:', error);
    }
  }

  async function toggleTheme() {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    await AsyncStorage.setItem('@theme_mode', newMode ? 'dark' : 'light');
  }

  function setTheme(mode) {
    const isDark = mode === 'dark';
    setIsDarkMode(isDark);
    AsyncStorage.setItem('@theme_mode', isDark ? 'dark' : 'light');
  }

  return (
    <ThemeContext.Provider value={{ isDarkMode, colors, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}