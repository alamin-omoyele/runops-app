// FILE: src/screens/onboarding/WorkspaceNameScreen.js

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { WORKSPACE_TYPES } from '../../constants/templates';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';

export default function WorkspaceNameScreen({ navigation, route }) {
  const { workspaceType } = route.params;
  const typeInfo = WORKSPACE_TYPES.find((t) => t.id === workspaceType);
  const [name, setName] = useState('');

  const placeholder = {
    food: 'e.g. Ola\'s Shawarma Stand',
    student: 'e.g. My Study Space',
    tailor: 'e.g. Bimpe Fashions',
    freelancer: 'e.g. My Freelance Ops',
    household: 'e.g. Our Household',
  }[workspaceType] || 'e.g. My Workspace';

  function handleNext() {
    if (!name.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Seeding', { workspaceType, workspaceName: name.trim() });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <View style={styles.container}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.typeEmoji}>{typeInfo?.emoji}</Text>
            <Text style={styles.title}>Name your workspace</Text>
            <Text style={styles.subtitle}>Use something short and recognisable.</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Workspace name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder={placeholder} placeholderTextColor={colors.textTertiary} maxLength={40} autoFocus returnKeyType="done" onSubmitEditing={handleNext} />
            <Text style={styles.charCount}>{name.length}/40</Text>
          </View>

          <TouchableOpacity style={[styles.button, !name.trim() && styles.buttonDisabled]} onPress={handleNext} disabled={!name.trim()} activeOpacity={0.85}>
            <Text style={styles.buttonText}>Set Up My Workspace →</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  kav: { flex: 1 },
  container: { flex: 1, padding: 24 },
  back: { marginBottom: 32 },
  backText: { ...typography.bodyMedium, color: colors.primary },
  header: { marginBottom: 40 },
  typeEmoji: { fontSize: 48, marginBottom: 16 },
  title: { ...typography.headlineMedium, marginBottom: 8 },
  subtitle: { ...typography.bodyMedium, color: colors.textSecondary, lineHeight: 22 },
  fieldGroup: { marginBottom: 32 },
  label: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 8 },
  input: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.outline, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, ...typography.bodyLarge, color: colors.textPrimary, marginBottom: 6 },
  charCount: { ...typography.labelSmall, color: colors.textTertiary, textAlign: 'right' },
  button: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 'auto' },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { ...typography.titleMedium, color: colors.textOnPrimary },
});