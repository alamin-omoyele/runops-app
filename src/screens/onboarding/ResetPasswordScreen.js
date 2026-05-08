// FILE: src/screens/onboarding/ResetPasswordScreen.js - v1.1 WITH DEEP LINK LISTENER

import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';

import { supabase } from '../../lib/supabase';
import { useTheme } from '../../context/ThemeContext';
import { typography } from '../../constants/typography';

export default function ResetPasswordScreen({ navigation }) {
  const { colors } = useTheme();

  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState('');
  const [success,         setSuccess]         = useState(false);
  const [sessionReady,    setSessionReady]    = useState(false);

  // Handle initial URL and listen for subsequent deep links
  useEffect(() => {
    handleInitialURL();
    
    // Listen for deep links while app is running
    const subscription = Linking.addEventListener('url', handleDeepLink);
    
    return () => subscription.remove();
  }, []);

  async function handleInitialURL() {
    const url = await Linking.getInitialURL();
    if (url) await processResetLink(url);
  }

  async function handleDeepLink(event) {
    await processResetLink(event.url);
  }

  async function processResetLink(url) {
    if (!url) return;
    
    const parsed = Linking.parse(url);
    const accessToken  = parsed.queryParams?.access_token;
    const refreshToken = parsed.queryParams?.refresh_token;
    const type         = parsed.queryParams?.type;

    if (type === 'recovery' && accessToken) {
      const { error: sessionError } = await supabase.auth.setSession({
        access_token:  accessToken,
        refresh_token: refreshToken || '',
      });

      if (sessionError) {
        setError('This reset link has expired. Please request a new one.');
        return;
      }
      setSessionReady(true);
    } else {
      setError('Invalid reset link. Please request a new one.');
    }
  }

  async function handleReset() {
    setError('');

    if (!password)                      { setError('Enter a new password.'); return; }
    if (password.length < 6)            { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword)   { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccess(true);

      await supabase.auth.signOut();

      setTimeout(() => navigation.replace('Auth'), 2500);
    } catch (err) {
      setError(err.message || 'Failed to update password. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const styles = makeStyles(colors);

  if (success) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.successEmoji}>✅</Text>
          <Text style={styles.successTitle}>Password updated</Text>
          <Text style={styles.successSub}>Taking you back to sign in…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!sessionReady && error) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.successEmoji}>⚠️</Text>
          <Text style={styles.successTitle}>Link expired</Text>
          <Text style={styles.successSub}>{error}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.replace('Auth')}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!sessionReady) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.successSub, { marginTop: 16 }]}>Verifying link…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Set new password</Text>
          <Text style={styles.subtitle}>
            Choose a strong password you haven't used before.
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>New password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 6 characters"
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
              autoFocus
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Confirm password</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat your password"
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleReset}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleReset}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={colors.textOnPrimary} />
              : <Text style={styles.buttonText}>Update Password</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    safe:      { flex: 1, backgroundColor: colors.background },
    container: { flex: 1, padding: 24, justifyContent: 'center' },
    centered:  { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },

    title:    { ...typography.headlineMedium, color: colors.textPrimary, marginBottom: 8 },
    subtitle: { ...typography.bodyMedium, color: colors.textSecondary, marginBottom: 32, lineHeight: 22 },

    fieldGroup: { marginBottom: 16 },
    label: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 6 },
    input: {
      backgroundColor: colors.surface,
      borderWidth:     1.5,
      borderColor:     colors.outline,
      borderRadius:    12,
      paddingHorizontal: 16,
      paddingVertical:   14,
      ...typography.bodyLarge,
      color: colors.textPrimary,
    },

    errorBox:  { backgroundColor: colors.dangerContainer, borderRadius: 10, padding: 12, marginBottom: 16 },
    errorText: { ...typography.bodyMedium, color: colors.danger },

    button: {
      backgroundColor: colors.primary,
      borderRadius:    14,
      paddingVertical: 16,
      alignItems:      'center',
      marginTop:       8,
    },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { ...typography.titleMedium, color: colors.textOnPrimary },

    successEmoji: { fontSize: 56, marginBottom: 16 },
    successTitle: { ...typography.headlineMedium, color: colors.textPrimary, marginBottom: 8, textAlign: 'center' },
    successSub:   { ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'center' },
  });
}