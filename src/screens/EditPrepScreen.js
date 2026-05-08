// FILE: src/screens/EditPrepScreen.js

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline } from '../services/offlineService';

export default function EditPrepScreen({ navigation, route }) {
  const { workspace } = useApp();
  const { colors } = useTheme();
  const { item, sectionName } = route.params || {};
  const isEditing = !!item;

  const [form, setForm] = useState({
    title: item?.title || '',
    section: item?.section || sectionName || '',
    sop_instructions: item?.sop_instructions || '',
    quantity: item?.quantity ? String(item.quantity) : '',
    unit: item?.unit || '',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave() {
    if (!form.title.trim()) { Alert.alert('Required', 'Please enter a task title'); return; }
    if (!form.section.trim()) { Alert.alert('Required', 'Please enter a section name'); return; }
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      const prepData = { 
        workspace_id: workspace.id, 
        title: form.title.trim(), 
        section: form.section.trim(), 
        sop_instructions: form.sop_instructions.trim(), 
        quantity: form.quantity ? parseFloat(form.quantity) : null, 
        unit: form.unit.trim() 
      };
      
      const online = await isOnline();
      
      if (isEditing) {
        if (online) {
          await supabase.from('prep_items').update(prepData).eq('id', item.id);
        } else {
          await queueAction({ type: 'UPDATE_PREP_ITEM', data: prepData, itemId: item.id });
          Alert.alert('Offline', 'Task update saved. Will sync when back online.');
        }
      } else {
        const { data: maxOrder } = await supabase.from('prep_items').select('order_index').eq('workspace_id', workspace.id).eq('section', form.section).order('order_index', { ascending: false }).limit(1);
        prepData.order_index = (maxOrder?.[0]?.order_index ?? -1) + 1;
        
        if (online) {
          await supabase.from('prep_items').insert([prepData]);
        } else {
          await queueAction({ type: 'ADD_PREP_ITEM', data: prepData });
          Alert.alert('Offline', 'Task saved locally. Will sync when back online.');
        }
      }
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (err) { 
      Alert.alert('Error', 'Failed to save. Please try again.'); 
    } finally { 
      setSaving(false); 
    }
  }

  async function handleDelete() {
    Alert.alert('Delete Task', `Are you sure you want to delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive', 
        onPress: async () => { 
          setDeleting(true);
          const online = await isOnline();
          
          if (online) {
            await supabase.from('prep_items').delete().eq('id', item.id);
          } else {
            await queueAction({ type: 'DELETE_PREP_ITEM', itemId: item.id });
            Alert.alert('Offline', 'Task will be deleted when back online.');
          }
          
          navigation.goBack(); 
        } 
      },
    ]);
  }

  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditing ? 'Edit Task' : 'New Task'}</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.saveBtnText}>Save</Text>}
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.content}>
          <View style={styles.field}>
            <Text style={styles.label}>Task Title *</Text>
            <TextInput 
              style={styles.input} 
              value={form.title} 
              onChangeText={(t) => setForm({ ...form, title: t })} 
              placeholder="e.g., Marinate chicken" 
              placeholderTextColor={colors.textTertiary}
            />
          </View>
          
          <View style={styles.field}>
            <Text style={styles.label}>Section *</Text>
            <TextInput 
              style={styles.input} 
              value={form.section} 
              onChangeText={(s) => setForm({ ...form, section: s })} 
              placeholder="e.g., Food Prep, Cleaning" 
              placeholderTextColor={colors.textTertiary}
            />
          </View>
          
          <View style={styles.field}>
            <Text style={styles.label}>Instructions (SOP)</Text>
            <TextInput 
              style={[styles.input, styles.textArea]} 
              value={form.sop_instructions} 
              onChangeText={(i) => setForm({ ...form, sop_instructions: i })} 
              placeholder="Step-by-step instructions..." 
              placeholderTextColor={colors.textTertiary}
              multiline 
              numberOfLines={4} 
              textAlignVertical="top" 
            />
            <Text style={styles.hint}>Optional: Add detailed instructions</Text>
          </View>
          
          <View style={styles.row}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Quantity</Text>
              <TextInput 
                style={styles.input} 
                value={form.quantity} 
                onChangeText={(q) => setForm({ ...form, quantity: q })} 
                placeholder="e.g., 500" 
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric" 
              />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Unit</Text>
              <TextInput 
                style={styles.input} 
                value={form.unit} 
                onChangeText={(u) => setForm({ ...form, unit: u })} 
                placeholder="g, kg, pieces" 
                placeholderTextColor={colors.textTertiary}
              />
            </View>
          </View>
          
          {isEditing && (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} disabled={deleting}>
              {deleting ? 
                <ActivityIndicator size="small" color={colors.danger} /> : 
                <>
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  <Text style={styles.deleteBtnText}>Delete Task</Text>
                </>
              }
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  kav: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.outline,
    backgroundColor: colors.background,
  },
  headerTitle: { ...typography.titleMedium, color: colors.textPrimary },
  saveBtnText: { ...typography.titleMedium, color: colors.primary },
  content: { flex: 1, padding: 16 },
  field: { marginBottom: 20 },
  label: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 8 },
  input: { 
    backgroundColor: colors.surface, 
    borderWidth: 1.5, 
    borderColor: colors.outline, 
    borderRadius: 12, 
    paddingHorizontal: 14, 
    paddingVertical: 12, 
    ...typography.bodyLarge, 
    color: colors.textPrimary 
  },
  textArea: { minHeight: 100 },
  hint: { ...typography.bodyMedium, color: colors.textTertiary, marginTop: 6 },
  row: { flexDirection: 'row', gap: 12 },
  deleteBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 8, 
    backgroundColor: colors.dangerContainer, 
    borderRadius: 12, 
    padding: 14, 
    marginTop: 32 
  },
  deleteBtnText: { ...typography.bodyMedium, color: colors.danger, fontFamily: 'DMSans_500Medium' },
});