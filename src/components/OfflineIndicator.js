// FILE: src/components/OfflineIndicator.js

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useTheme } from '../context/ThemeContext';

export default function OfflineIndicator() {
  const [isConnected, setIsConnected] = useState(true);
  const { colors } = useTheme();

  useEffect(() => {
    let isMounted = true;
    
    const unsubscribe = NetInfo.addEventListener(state => {
      if (isMounted) {
        setIsConnected(state.isConnected && state.isInternetReachable);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  if (isConnected) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.warningContainer }]}>
      <View style={styles.content}>
        <ActivityIndicator size="small" color={colors.warning} />
        <Text style={[styles.text, { color: colors.warning }]}>
          Offline Mode • Changes will sync when online
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 10,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
  },
});