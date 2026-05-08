// FILE: src/components/CustomTabBar.js

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function CustomTabBar() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { workspace } = useApp();
  const navigation = useNavigation();
  const route = useRoute();
  
  const currentScreen = route.name;

  const showStock = workspace && ['food', 'tailor', 'household'].includes(workspace.type);
  const showOrders = workspace && ['food', 'tailor', 'freelancer'].includes(workspace.type);

  const allTabs = [
    { name: 'Home', icon: 'home', label: 'Home' },
    { name: 'Prep', icon: 'checkbox', label: 'Prep' },
    { name: 'Stock', icon: 'cube', label: 'Stock', show: showStock },
    { name: 'Orders', icon: 'receipt', label: 'Orders', show: showOrders },
    { name: 'Settings', icon: 'settings', label: 'Settings' },
  ];

  const tabs = allTabs.filter(tab => tab.show !== false);

  return (
    <View style={[styles.container, { 
      backgroundColor: colors.surface,
      borderTopColor: colors.outline,
      paddingBottom: insets.bottom || 8,
    }]}>
      {tabs.map((tab) => {
        const isFocused = currentScreen === tab.name;
        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.tab}
            onPress={() => navigation.navigate(tab.name)}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={isFocused ? tab.icon : `${tab.icon}-outline`} 
              size={22} 
              color={isFocused ? colors.primary : colors.textTertiary} 
            />
            <Text style={[
              styles.label, 
              { color: isFocused ? colors.primary : colors.textTertiary }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  label: {
    fontSize: 11,
    fontFamily: 'DMSans_500Medium',
    marginTop: 4,
  },
});