// FILE: src/screens/onboarding/AuthCallbackScreen.js

import { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';

export default function AuthCallbackScreen({ navigation, route }) {
  useEffect(() => {
    handleCallback();
  }, []);

  async function handleCallback() {
    try {
      const url = route.params?.url;
      if (url) {
        const hash = url.split('#')[1];
        if (hash) {
          const params = new URLSearchParams(hash);
          const access_token = params.get('access_token');
          const refresh_token = params.get('refresh_token');
          
          if (access_token && refresh_token) {
            await supabase.auth.setSession({ access_token, refresh_token });
          }
        }
      }
      
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // Show success message
        Alert.alert(
          'Email Verified! 🎉',
          'Your email has been confirmed successfully. You can now start using RunOps.',
          [
            {
              text: 'Continue',
              onPress: async () => {
                // Check if user has a workspace
                const { data: workspaces } = await supabase
                  .from('workspaces')
                  .select('*')
                  .eq('user_id', session.user.id);
                
                if (!workspaces || workspaces.length === 0) {
                  navigation.replace('WorkspaceType');
                } else {
                  navigation.replace('Main');
                }
              }
            }
          ]
        );
      } else {
        // No session - verification failed
        Alert.alert(
          'Verification Failed',
          'Unable to verify your email. The link may have expired. Please try signing up again.',
          [{ text: 'OK', onPress: () => navigation.replace('Auth') }]
        );
      }
    } catch (error) {
      console.error('Callback error:', error);
      Alert.alert(
        'Error',
        'Something went wrong during verification. Please try again.',
        [{ text: 'OK', onPress: () => navigation.replace('Auth') }]
      );
    }
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>Verifying your email...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  text: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 16 },
});