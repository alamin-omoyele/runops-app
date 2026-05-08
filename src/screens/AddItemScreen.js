// FILE: src/screens/AddItemScreen.js

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline } from '../services/offlineService';

export default function AddItemScreen({ navigation }) {
  const { workspace } = useApp();
  const { colors } = useTheme();
  const [form, setForm] = useState({ name: '', unit: '', current_quantity: '', threshold: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (!form.name.trim()) { setError('Item name is required.'); return; }
    if (!form.unit.trim()) { setError('Unit is required.'); return; }
    
    setSaving(true);
    const itemData = {
      workspace_id: workspace.id,
      name: form.name.trim(),
      unit: form.unit.trim(),
      current_quantity: parseFloat(form.current_quantity) || 0,
      threshold: parseFloat(form.threshold) || 0,
    };
    
    const online = await isOnline();
    
    if (online) {
      try {
        await supabase.from('stock_items').insert(itemData);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      } catch (err) { setError(err.message || 'Failed to save.'); }
    } else {
      await queueAction({ type: 'ADD_STOCK_ITEM', data: itemData });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Offline', 'Item saved locally. Will sync when back online.');
      navigation.goBack();
    }
    setSaving(false);
  }

  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="close" size={22} color={colors.textPrimary} /></TouchableOpacity>
          <Text style={styles.headerTitle}>Add Stock Item</Text>
          <View style={{ width: 30 }} />
        </View>
        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.field}><Text style={styles.label}>Item name *</Text><TextInput style={styles.input} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. Chicken" placeholderTextColor={colors.textTertiary} /></View>
          <View style={styles.field}><Text style={styles.label}>Unit *</Text><TextInput style={styles.input} value={form.unit} onChangeText={(v) => setForm({ ...form, unit: v })} placeholder="e.g. kg, pieces" placeholderTextColor={colors.textTertiary} /></View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}><Text style={styles.label}>Current quantity</Text><TextInput style={styles.input} value={form.current_quantity} onChangeText={(v) => setForm({ ...form, current_quantity: v })} placeholder="0" keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><Text style={styles.label}>Alert threshold</Text><TextInput style={styles.input} value={form.threshold} onChangeText={(v) => setForm({ ...form, threshold: v })} placeholder="0" keyboardType="numeric" /></View>
          </View>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <TouchableOpacity style={[styles.saveBtn, saving && styles.saveBtnDisabled]} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={styles.saveBtnText}>Save Item</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.outline },
  headerTitle: { ...typography.titleMedium, color: colors.textPrimary },
  form: { padding: 20, paddingBottom: 40 },
  field: { marginBottom: 16 },
  label: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.outline, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, ...typography.bodyLarge, color: colors.textPrimary },
  row: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  errorBox: { backgroundColor: colors.dangerContainer, borderRadius: 10, padding: 12, marginBottom: 16 },
  errorText: { ...typography.bodyMedium, color: colors.danger },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { ...typography.titleMedium, color: colors.textOnPrimary },
});