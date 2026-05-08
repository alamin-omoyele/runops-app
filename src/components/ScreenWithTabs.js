// FILE: src/components/ScreenWithTabs.js

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import CustomTabBar from './CustomTabBar';

export default function ScreenWithTabs({ children }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();

  // Create a fake state for the tab bar
  const tabState = {
    index: ['Home', 'Prep', 'Stock', 'Orders', 'Settings'].indexOf(route.name),
    routes: [
      { name: 'Home' }, { name: 'Prep' }, { name: 'Stock' }, 
      { name: 'Orders' }, { name: 'Settings' }
    ],
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        {children}
      </View>
      <CustomTabBar state={tabState} navigation={navigation} />
    </View>
  );
}