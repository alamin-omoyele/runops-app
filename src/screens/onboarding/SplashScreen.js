// FILE: src/screens/onboarding/SplashScreen.js

import React, { useEffect } from 'react';
import { View, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { colors } from '../../constants/colors';

export default function SplashScreen({ navigation }) {
  const { setUser, setWorkspace } = useApp();

  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Auth' }],
        });
        return;
      }

      setUser({ id: session.user.id, email: session.user.email });

      const { data: workspaces } = await supabase
        .from('workspaces')
        .select('*')
        .eq('user_id', session.user.id);

      if (!workspaces || workspaces.length === 0) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'WorkspaceType' }],
        });
      } else {
        setWorkspace(workspaces[0]);
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      }
    } catch (err) {
      console.error('Session check failed:', err);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Auth' }],
      });
    }
  }

  return (
    <LinearGradient
      colors={[colors.primaryLight, colors.background]}
      style={styles.container}
    >
      <View style={styles.inner}>
        <Image 
          source={require('../../../assets/splash.png')}
          style={styles.splashImage}
          resizeMode="cover"
        />
        <ActivityIndicator 
          color={colors.primary} 
          size="large" 
          style={styles.loader} 
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  loader: {
    position: 'absolute',
    bottom: 80,
  },
});