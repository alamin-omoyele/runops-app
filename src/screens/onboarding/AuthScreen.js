// FILE: src/screens/onboarding/AuthScreen.js

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert, Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';

export default function AuthScreen({ navigation }) {
  const { setUser, setWorkspace } = useApp();
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit() {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please fill in both fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            emailRedirectTo: 'runops://auth-callback',
          }
        });
        
        // Handle duplicate signup
        if (signUpError) {
          if (signUpError.message.includes('already registered')) {
            Alert.alert(
              'Account Exists',
              'An account with this email already exists. Please sign in instead.',
              [
                { text: 'Sign In', onPress: () => setMode('signin') },
                { text: 'Cancel', style: 'cancel' }
              ]
            );
          } else {
            throw signUpError;
          }
          return;
        }

        if (data.user) {
          Alert.alert(
            'Verify Your Email',
            `We sent a confirmation link to ${email}. Click the link to verify your account, then sign in.`,
            [{ text: 'OK', onPress: () => setMode('signin') }]
          );
          setEmail('');
          setPassword('');
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        
        // Handle unconfirmed email
        if (signInError) {
          if (signInError.message.includes('Email not confirmed')) {
            Alert.alert(
              'Email Not Verified',
              'Please check your email and click the confirmation link before signing in.',
              [
                { text: 'Resend Email', onPress: () => resendConfirmation() },
                { text: 'OK', style: 'cancel' }
              ]
            );
          } else {
            throw signInError;
          }
          return;
        }

        setUser({ id: data.user.id, email: data.user.email });

        const { data: workspaces } = await supabase
          .from('workspaces')
          .select('*')
          .eq('user_id', data.user.id);

        if (!workspaces || workspaces.length === 0) {
          navigation.replace('WorkspaceType');
        } else {
          setWorkspace(workspaces[0]);
          navigation.replace('Main');
        }
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err.message || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    if (!email.trim()) {
      setError('Please enter your email address first');
      return;
    }

    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: 'runops://auth-callback',
        }
      });
      
      if (error) throw error;
      
      Alert.alert(
        'Confirmation Email Sent',
        `A new confirmation link has been sent to ${email}. Please check your inbox.`
      );
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to resend confirmation email');
    } finally {
      setResending(false);
    }
  }

  async function handleForgotPassword() {
    if (!resetEmail.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setResetting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: 'runops://reset-password',
      });
      
      if (error) throw error;
      
      Alert.alert(
        'Password Reset Email Sent',
        `We sent a password reset link to ${resetEmail}. Click the link in the email to create a new password.\n\nYour old password will no longer work after reset.`,
        [{ text: 'OK', onPress: () => setShowResetPassword(false) }]
      );
      setResetEmail('');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to send reset email');
    } finally {
      setResetting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          
          {/* Reset Password Modal */}
          <Modal
            visible={showResetPassword}
            animationType="fade"
            transparent={true}
            onRequestClose={() => setShowResetPassword(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Reset Password</Text>
                <Text style={styles.modalSubtitle}>We'll send a reset link to your email</Text>
                <TextInput
                  style={styles.modalInput}
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  placeholder="Email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={styles.modalCancel} onPress={() => setShowResetPassword(false)}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalSend} onPress={handleForgotPassword} disabled={resetting}>
                    <Text style={styles.modalSendText}>{resetting ? 'Sending...' : 'Send Reset Link'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          {/* Header */}
          <View style={styles.header}>
            <Image 
              source={require('../../../assets/icon.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>RunOps</Text>
            <Text style={styles.subtitle}>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity style={[styles.tab, mode === 'signup' && styles.tabActive]} onPress={() => { setMode('signup'); setError(''); }}>
              <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>Sign Up</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, mode === 'signin' && styles.tabActive]} onPress={() => { setMode('signin'); setError(''); }}>
              <Text style={[styles.tabText, mode === 'signin' && styles.tabTextActive]}>Sign In</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput 
                style={styles.input} 
                value={email} 
                onChangeText={setEmail} 
                placeholder="you@example.com" 
                placeholderTextColor={colors.textTertiary} 
                keyboardType="email-address" 
                autoCapitalize="none" 
                autoCorrect={false} 
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput 
                  style={styles.passwordInput}
                  value={password} 
                  onChangeText={setPassword} 
                  placeholder={mode === 'signup' ? 'Min. 6 characters' : 'Your password'} 
                  placeholderTextColor={colors.textTertiary} 
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon} 
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons 
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                    size={22} 
                    color={colors.textTertiary} 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {mode === 'signin' && (
              <TouchableOpacity onPress={() => setShowResetPassword(true)} style={styles.forgotLink}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {mode === 'signup' && (
              <Text style={styles.hintText}>
                We'll send you a confirmation email to verify your account.
              </Text>
            )}

            {error && error.includes('Email not confirmed') ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={resendConfirmation} disabled={resending} style={styles.resendButton}>
                  <Text style={styles.resendText}>{resending ? 'Sending...' : 'Resend confirmation email'}</Text>
                </TouchableOpacity>
              </View>
            ) : error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={styles.buttonText}>{mode === 'signup' ? 'Create Account' : 'Sign In'}</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 80, height: 80, marginBottom: 16, borderRadius: 16 },
  title: { ...typography.headlineMedium, color: colors.primary, marginBottom: 4 },
  subtitle: { ...typography.bodyMedium, color: colors.textSecondary },
  tabRow: { flexDirection: 'row', backgroundColor: colors.surfaceVariant, borderRadius: 12, padding: 4, marginBottom: 32 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: colors.surface, elevation: 2 },
  tabText: { ...typography.labelLarge, color: colors.textSecondary },
  tabTextActive: { ...typography.labelLarge, color: colors.primary },
  form: { gap: 16 },
  fieldGroup: { gap: 6 },
  label: { ...typography.labelLarge, color: colors.textSecondary },
  input: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.outline, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, ...typography.bodyLarge, color: colors.textPrimary },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.outline, borderRadius: 12 },
  passwordInput: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, ...typography.bodyLarge, color: colors.textPrimary },
  eyeIcon: { paddingHorizontal: 16 },
  forgotLink: { alignSelf: 'flex-end', marginTop: 4 },
  forgotText: { ...typography.bodyMedium, color: colors.primary },
  hintText: { ...typography.bodySmall, color: colors.textTertiary, textAlign: 'center', marginTop: 4 },
  errorBox: { backgroundColor: colors.dangerContainer, borderRadius: 10, padding: 12 },
  errorText: { ...typography.bodyMedium, color: colors.danger },
  resendButton: { marginTop: 8, alignItems: 'center' },
  resendText: { ...typography.bodyMedium, color: colors.primary, fontWeight: 'bold' },
  button: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { ...typography.titleMedium, color: colors.textOnPrimary },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, width: '85%', maxWidth: 350 },
  modalTitle: { ...typography.titleMedium, textAlign: 'center', marginBottom: 8 },
  modalSubtitle: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center', marginBottom: 16 },
  modalInput: { backgroundColor: colors.surfaceVariant, borderRadius: 12, padding: 12, ...typography.bodyLarge, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, backgroundColor: colors.surfaceVariant, padding: 12, borderRadius: 10, alignItems: 'center' },
  modalCancelText: { ...typography.bodyMedium, color: colors.textSecondary },
  modalSend: { flex: 1, backgroundColor: colors.primary, padding: 12, borderRadius: 10, alignItems: 'center' },
  modalSendText: { ...typography.bodyMedium, color: colors.textOnPrimary, fontFamily: 'DMSans_500Medium' },
});