// FILE: src/screens/ItemDetailScreen.js

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline } from '../services/offlineService';

export default function ItemDetailScreen({ navigation, route }) {
  const { workspace } = useApp();
  const { colors } = useTheme();
  const { item: initialItem } = route.params;
  const [item, setItem] = useState(initialItem);
  const [history, setHistory] = useState([]);
  const [delta, setDelta] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { loadHistory(); }, []);

  async function loadHistory() {
    const { data } = await supabase
      .from('stock_history')
      .select('*')
      .eq('stock_item_id', item.id)
      .order('created_at', { ascending: false })
      .limit(20);
    setHistory(data || []);
    setLoading(false);
  }

  async function applyChange(direction) {
    const amount = parseFloat(delta);
    if (!delta || isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const change = direction === 'add' ? amount : -amount;
    let newQty = item.current_quantity + change;
    newQty = Math.round(newQty * 100) / 100;
    newQty = Math.max(0, newQty);
    const roundedChange = Math.round(change * 100) / 100;

    setSaving(true);
    
    const online = await isOnline();
    
    if (online) {
      try {
        await supabase.from('stock_items').update({ current_quantity: newQty }).eq('id', item.id);
        await supabase.from('stock_history').insert({
          stock_item_id: item.id,
          change_amount: roundedChange,
          note: note.trim() || (direction === 'add' ? 'Restocked' : 'Used'),
        });
        setItem((prev) => ({ ...prev, current_quantity: newQty }));
        setDelta('');
        setNote('');
        loadHistory();
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err) {
        Alert.alert('Error', 'Failed to update quantity');
      }
    } else {
      await queueAction({
        type: 'UPDATE_STOCK_QUANTITY',
        itemId: item.id,
        quantity: newQty,
        history: {
          stock_item_id: item.id,
          change_amount: roundedChange,
          note: note.trim() || (direction === 'add' ? 'Restocked' : 'Used'),
        },
      });
      setItem((prev) => ({ ...prev, current_quantity: newQty }));
      setDelta('');
      setNote('');
      Alert.alert('Offline', 'Quantity update saved. Will sync when back online.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    
    setSaving(false);
  }

  async function handleDelete() {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const online = await isOnline();
              if (online) {
                await supabase.from('stock_items').delete().eq('id', item.id);
              } else {
                await queueAction({ type: 'DELETE_STOCK_ITEM', itemId: item.id });
                Alert.alert('Offline', 'Item will be deleted when back online');
              }
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', 'Failed to delete item');
              setDeleting(false);
            }
          },
        },
      ]
    );
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  const currentQty = Math.round(item.current_quantity * 100) / 100;
  const threshold = item.threshold;
  const level = currentQty <= 0 ? 'danger' : currentQty <= threshold ? 'danger' : currentQty <= threshold * 2 ? 'warning' : 'good';
  const levelColor = { danger: colors.stockDanger, warning: colors.stockWarning, good: colors.stockGood };

  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{item.name}</Text>
          <TouchableOpacity onPress={handleDelete} disabled={deleting} style={styles.deleteBtn}>
            {deleting ? <ActivityIndicator size="small" color={colors.danger} /> : <Ionicons name="trash-outline" size={22} color={colors.danger} />}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <View style={styles.heroCard}>
            <Text style={styles.heroLabel}>Current stock</Text>
            <Text style={[styles.heroQty, { color: levelColor[level] }]}>
              {currentQty} <Text style={styles.heroUnit}>{item.unit}</Text>
            </Text>
            <Text style={styles.heroThreshold}>Alert threshold: {threshold} {item.unit}</Text>
          </View>

          <View style={styles.updateCard}>
            <Text style={styles.updateLabel}>Update quantity</Text>
            <View style={styles.inputRow}>
              <TextInput style={styles.deltaInput} value={delta} onChangeText={setDelta} placeholder="Enter amount" placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" />
              <Text style={styles.deltaUnit}>{item.unit}</Text>
            </View>
            <TextInput style={styles.noteInput} value={note} onChangeText={setNote} placeholder="Note (optional)" placeholderTextColor={colors.textTertiary} />
            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.updateBtn, styles.deductBtn]} onPress={() => applyChange('deduct')} disabled={saving}>
                <Ionicons name="remove" size={16} color={colors.danger} />
                <Text style={[styles.updateBtnText, { color: colors.danger }]}>Deduct used</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.updateBtn, styles.addBtn]} onPress={() => applyChange('add')} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.textOnPrimary} size="small" /> : <>
                  <Ionicons name="add" size={16} color={colors.textOnPrimary} />
                  <Text style={[styles.updateBtnText, { color: colors.textOnPrimary }]}>Restock</Text>
                </>}
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.historyTitle}>History</Text>
          {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} /> : history.length === 0 ? <Text style={styles.noHistory}>No updates yet.</Text> : history.map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <View style={[styles.historyDot, { backgroundColor: h.change_amount > 0 ? colors.stockGood : colors.stockDanger }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.historyNote}>{h.change_amount > 0 ? '+' : ''}{Math.round(h.change_amount * 100) / 100} {item.unit}{h.note ? `  ·  ${h.note}` : ''}</Text>
                <Text style={styles.historyDate}>{formatDate(h.created_at)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { padding: 4 },
  deleteBtn: { padding: 8 },
  headerTitle: { ...typography.titleMedium, color: colors.textPrimary },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  heroCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 16, elevation: 2 },
  heroLabel: { ...typography.labelSmall, color: colors.textTertiary, marginBottom: 8 },
  heroQty: { fontFamily: 'DMSans_700Bold', fontSize: 48, lineHeight: 56 },
  heroUnit: { fontSize: 24, fontFamily: 'DMSans_400Regular', color: colors.textSecondary },
  heroThreshold: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 6 },
  updateCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 24, gap: 10, elevation: 2 },
  updateLabel: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deltaInput: { flex: 1, backgroundColor: colors.surfaceVariant, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, ...typography.bodyLarge, color: colors.textPrimary },
  deltaUnit: { ...typography.bodyMedium, color: colors.textSecondary },
  noteInput: { backgroundColor: colors.surfaceVariant, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, ...typography.bodyMedium, color: colors.textPrimary },
  btnRow: { flexDirection: 'row', gap: 8 },
  updateBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, paddingVertical: 12 },
  deductBtn: { backgroundColor: colors.dangerContainer },
  addBtn: { backgroundColor: colors.primary },
  updateBtnText: { ...typography.labelLarge },
  historyTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 12 },
  noHistory: { ...typography.bodyMedium, color: colors.textTertiary },
  historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  historyDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  historyNote: { ...typography.bodyMedium, fontFamily: 'DMSans_500Medium', color: colors.textPrimary },
  historyDate: { ...typography.labelLarge, color: colors.textTertiary, marginTop: 2 },
});