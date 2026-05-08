// FILE: src/screens/StockScreen.js - WITH TAB BAR

import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline, loadWithOffline } from '../services/offlineService';
import OfflineIndicator from '../components/OfflineIndicator';

function stockLevel(item) {
  if (item.current_quantity <= 0) return 'danger';
  if (item.current_quantity <= item.threshold) return 'danger';
  if (item.current_quantity <= item.threshold * 2) return 'warning';
  return 'good';
}

function getLevelConfig(colors) {
  return {
    danger: { label: 'Critical', color: colors.stockDanger, bg: colors.stockDangerBg, icon: 'alert-circle' },
    warning: { label: 'Running Low', color: colors.stockWarning, bg: colors.stockWarningBg, icon: 'warning' },
    good: { label: 'Stocked', color: colors.stockGood, bg: colors.stockGoodBg, icon: 'checkmark-circle' },
  };
}

export default function StockScreen() {
  const { workspace } = useApp();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const LEVEL_CONFIG = getLevelConfig(colors);

  useFocusEffect(useCallback(() => { if (workspace) loadStock(); }, [workspace]));

  async function loadStock() {
    try {
      const fetchStock = async () => {
        const { data, error } = await supabase
          .from('stock_items')
          .select('*')
          .eq('workspace_id', workspace.id)
          .order('name', { ascending: true });
        if (error) throw error;
        return data || [];
      };

      const data = await loadWithOffline(`stock_${workspace.id}`, fetchStock);
      
      const grouped = { danger: [], warning: [], good: [] };
      (data || []).forEach((item) => grouped[stockLevel(item)].push(item));
      const built = [];
      if (grouped.danger.length) built.push({ title: 'danger', data: grouped.danger });
      if (grouped.warning.length) built.push({ title: 'warning', data: grouped.warning });
      if (grouped.good.length) built.push({ title: 'good', data: grouped.good });
      setSections(built);
    } catch (err) { console.error('StockScreen load error:', err); } finally { setLoading(false); }
  }

  async function deleteStockItem(item) {
    Alert.alert(
      'Delete Item',
      `Remove "${item.name}" from your stock?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const online = await isOnline();
            
            if (online) {
              const { error } = await supabase.from('stock_items').delete().eq('id', item.id);
              if (error) {
                Alert.alert('Error', 'Failed to delete item');
                return;
              }
            } else {
              await queueAction({
                type: 'DELETE_STOCK_ITEM',
                itemId: item.id,
              });
              Alert.alert('Offline', 'Item will be deleted when back online');
            }
            
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            loadStock();
          },
        },
      ]
    );
  }

  async function onRefresh() { setRefreshing(true); await loadStock(); setRefreshing(false); }

  const styles = getStyles(colors);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <View style={styles.loader}><ActivityIndicator color={colors.primary} size="large" /></View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <OfflineIndicator />
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Stock Tracker</Text>
            <Text style={styles.subtitle}>{sections.flatMap(s => s.data).length} items · {(sections.find(s => s.title === 'danger')?.data || []).length} critical</Text>
          </View>
        </View>
        <SectionList 
          sections={sections} 
          keyExtractor={(item) => item.id} 
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />} 
          contentContainerStyle={styles.listContent} 
          stickySectionHeadersEnabled={false} 
          renderSectionHeader={({ section }) => { 
            const cfg = LEVEL_CONFIG[section.title]; 
            return (
              <View style={styles.sectionHeader}>
                <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                <Text style={[styles.sectionTitle, { color: cfg.color }]}>{cfg.label}</Text>
              </View>
            ); 
          }} 
          renderItem={({ item }) => { 
            const level = stockLevel(item); 
            const cfg = LEVEL_CONFIG[level]; 
            return (
              <View style={styles.itemCard}>
                <TouchableOpacity 
                  style={styles.itemTouchable}
                  onPress={() => navigation.navigate('ItemDetail', { item })}
                  activeOpacity={0.7}
                >
                  <View style={styles.itemLeft}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemUnit}>{Math.round(item.current_quantity * 100) / 100} {item.unit} remaining</Text>
                  </View>
                  <View style={[styles.levelBadge, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.levelText, { color: cfg.color }]}>{Math.round(item.current_quantity * 100) / 100} {item.unit}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteStockItem(item)} style={styles.deleteIcon}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              </View>
            ); 
          }} 
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📦</Text>
              <Text style={styles.emptyTitle}>No stock items yet</Text>
              <Text style={styles.emptySubtitle}>Tap the + button to add your first item.</Text>
            </View>
          } 
        />
        <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddItem')}>
          <Ionicons name="add" size={28} color={colors.textOnPrimary} />
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { ...typography.titleLarge, color: colors.textPrimary },
  subtitle: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 2 },
  listContent: { padding: 16, paddingBottom: 100 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, marginBottom: 8, paddingHorizontal: 4 },
  sectionTitle: { ...typography.labelSmall },
  itemCard: { backgroundColor: colors.surface, borderRadius: 14, marginBottom: 8, elevation: 2, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  itemTouchable: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  itemLeft: { flex: 1 },
  itemName: { ...typography.bodyLarge, fontFamily: 'DMSans_500Medium', color: colors.textPrimary },
  itemUnit: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 2 },
  levelBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  levelText: { ...typography.labelLarge },
  deleteIcon: { paddingHorizontal: 14, paddingVertical: 14, borderLeftWidth: 1, borderLeftColor: colors.outlineVariant },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 6 },
  emptySubtitle: { ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'center' },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 8 },
});