// FILE: App.js

import 'react-native-url-polyfill/auto';
import React, { useEffect, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import * as SplashScreen from 'expo-splash-screen';
import { View, Text, TextInput, Platform } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';

import { AppProvider } from './src/context/AppContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import RootNavigator from './src/navigation';
import { setupOfflineSync, syncQueue } from './src/services/offlineService';

// Limit font scaling globally
Text.defaultProps = Text.defaultProps || {};
Text.defaultProps.maxFontSizeMultiplier = 1.3;
TextInput.defaultProps = TextInput.defaultProps || {};
TextInput.defaultProps.maxFontSizeMultiplier = 1.3;

SplashScreen.preventAutoHideAsync();

// Separate component so it can consume ThemeContext
function AppContent() {
  const { colors, isDarkMode } = useTheme();

  useEffect(() => {
    const unsubscribe = setupOfflineSync(() => {});
    syncQueue();
    return () => unsubscribe();
  }, []);

  // Set navigation bar on Android (works in release builds)
  useEffect(() => {
    if (Platform.OS === 'android') {
      const setupNavBar = async () => {
        try {
          // Transparent navigation bar
          await NavigationBar.setBackgroundColorAsync('transparent');
          // White icons for dark content, dark icons for light content
          await NavigationBar.setButtonStyleAsync(isDarkMode ? 'light' : 'dark');
          await NavigationBar.setVisibilityAsync('visible');
          await NavigationBar.setBehaviorAsync('overlay-swipe');
        } catch (error) {
          console.log('Nav bar error:', error);
        }
      };
      setupNavBar();
    }
  }, [isDarkMode]);

  if (!colors) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar
        style={isDarkMode ? 'light' : 'dark'}
        backgroundColor="transparent"
        translucent
      />
      <RootNavigator />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppProvider>
            <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
              <AppContent />
            </View>
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}