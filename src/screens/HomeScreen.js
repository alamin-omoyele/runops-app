// FILE: src/screens/HomeScreen.js - v1.1 WITH OFFLINE CACHING (FIXED IMPORT)

import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, RefreshControl, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { loadWithOffline, isOnline, queueAction } from '../services/offlineService';
import OfflineIndicator from '../components/OfflineIndicator';

function getToday() { return new Date().toISOString().split('T')[0]; }
function formatCurrency(n) { return '₦' + Number(n || 0).toLocaleString('en-NG'); }
function greeting() { const h = new Date().getHours(); if (h < 12) return 'Good morning'; if (h < 17) return 'Good afternoon'; return 'Good evening'; }

export default function HomeScreen() {
  const { workspace, user, setUser, setWorkspace } = useApp();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const today = getToday();

  const [stats, setStats] = useState({ orders: 0, revenue: 0, prepDone: 0, prepTotal: 0 });
  const [lowStock, setLowStock] = useState([]);
  const [prepPreview, setPrepPreview] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const styles = useMemo(() => getStyles(colors), [colors]);

  useFocusEffect(useCallback(() => { if (workspace) loadData(); }, [workspace]));

  async function loadData() {
    if (!workspace) return;
    try {
      await Promise.all([loadStats(), loadLowStock(), loadPrepPreview()]);
    } catch (err) { console.error('HomeScreen load error:', err); } finally { setLoading(false); }
  }

  async function loadStats() {
    const wid = workspace.id;
    
    const fetchStats = async () => {
      const [ordersRes, allPrepRes, donePrepRes] = await Promise.all([
        supabase.from('orders').select('quantity, unit_price').eq('workspace_id', wid).eq('date', today),
        supabase.from('prep_items').select('id').eq('workspace_id', wid),
        supabase.from('prep_completions').select('id').eq('workspace_id', wid).eq('date', today).eq('status', 'done'),
      ]);
      const revenue = (ordersRes.data || []).reduce((s, o) => s + o.quantity * o.unit_price, 0);
      return {
        orders: (ordersRes.data || []).reduce((s, o) => s + o.quantity, 0),
        revenue,
        prepDone: (donePrepRes.data || []).length,
        prepTotal: (allPrepRes.data || []).length,
      };
    };
    
    const cachedStats = await loadWithOffline(`home_stats_${wid}_${today}`, fetchStats);
    if (cachedStats) setStats(cachedStats);
  }

  async function loadLowStock() {
    const fetchLowStock = async () => {
      const { data } = await supabase.from('stock_items').select('*').eq('workspace_id', workspace.id);
      return (data || []).filter((i) => i.current_quantity <= i.threshold);
    };
    const cached = await loadWithOffline(`home_lowstock_${workspace.id}`, fetchLowStock);
    if (cached) setLowStock(cached);
  }

  async function loadPrepPreview() {
    const fetchPreview = async () => {
      const { data: items } = await supabase.from('prep_items').select('id, title, section').eq('workspace_id', workspace.id).order('order_index', { ascending: true }).limit(5);
      const { data: completions } = await supabase.from('prep_completions').select('prep_item_id, status').eq('workspace_id', workspace.id).eq('date', today);
      const completionMap = {};
      (completions || []).forEach((c) => { completionMap[c.prep_item_id] = c.status; });
      return (items || []).map((item) => ({ ...item, status: completionMap[item.id] || 'pending' }));
    };
    const cached = await loadWithOffline(`home_preview_${workspace.id}_${today}`, fetchPreview);
    if (cached) setPrepPreview(cached);
  }

  async function quickTogglePrep(itemId, currentStatus) {
    const newStatus = currentStatus === 'done' ? 'pending' : 'done';
    setPrepPreview((prev) => prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item)));
    if (newStatus === 'done') setStats((prev) => ({ ...prev, prepDone: prev.prepDone + 1 }));
    else if (currentStatus === 'done') setStats((prev) => ({ ...prev, prepDone: prev.prepDone - 1 }));
    
    const online = await isOnline();
    const action = { type: 'MARK_PREP_COMPLETION', data: { prep_item_id: itemId, workspace_id: workspace.id, date: getToday(), status: newStatus } };
    
    if (online) {
      const { error } = await supabase.from('prep_completions').upsert(action.data, { onConflict: 'prep_item_id,date' });
      if (error) loadData();
    } else {
      await queueAction(action);
    }
  }

  async function handleLogout() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await supabase.auth.signOut(); setUser(null); setWorkspace(null); navigation.replace('Auth'); } },
    ]);
  }

  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  const prepProgress = stats.prepTotal > 0 ? Math.round((stats.prepDone / stats.prepTotal) * 100) : 0;
  const statusIcon = { done: 'checkmark-circle', skipped: 'arrow-forward-circle', pending: 'ellipse-outline' };
  const statusColor = { done: colors.success, skipped: colors.warning, pending: colors.textTertiary };

  const templateType = workspace?.type || 'food';
  const showStock = ['food', 'tailor', 'household'].includes(templateType);
  const showOrders = ['food', 'tailor', 'freelancer'].includes(templateType);

  if (loading && !refreshing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <OfflineIndicator />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
          <View style={styles.header}>
            <View><Text style={styles.greeting}>{greeting()},</Text><Text style={styles.workspaceName}>{workspace?.name || 'Loading...'}</Text></View>
            <View style={styles.headerRight}>
              <View style={styles.dateChip}><Text style={styles.dateText}>{new Date().toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}</Text></View>
              <TouchableOpacity onPress={handleLogout}><Ionicons name="log-out-outline" size={22} color={colors.textTertiary} /></TouchableOpacity>
            </View>
          </View>

          {lowStock.length > 0 && (
            <TouchableOpacity style={styles.alertBanner} onPress={() => navigation.navigate('Stock')}>
              <Ionicons name="warning" size={18} color={colors.warning} />
              <Text style={styles.alertText}>{lowStock.length} item{lowStock.length > 1 ? 's' : ''} running low — {lowStock.slice(0, 2).map((i) => i.name).join(', ')}{lowStock.length > 2 ? '…' : ''}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.warning} />
            </TouchableOpacity>
          )}

          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardLarge]}>
              <Text style={styles.statLabel}>
                {templateType === 'student' ? 'Tasks Done' : 
                 templateType === 'tailor' ? "Today's Earnings" : 
                 templateType === 'freelancer' ? 'Projects Done' : 
                 templateType === 'household' ? 'Chores Today' : 
                 'Revenue Today'}
              </Text>
              <Text style={styles.statValue}>
                {templateType === 'student' ? `${stats.prepDone}/${stats.prepTotal}` : 
                 templateType === 'freelancer' ? stats.orders : 
                 templateType === 'household' ? `${stats.prepDone}/${stats.prepTotal}` : 
                 formatCurrency(stats.revenue)}
              </Text>
            </View>
            <View style={[styles.statCard, styles.statCardSmall]}>
              <Text style={styles.statLabel}>
                {templateType === 'household' ? 'Low Stock' : 'Prep done'}
              </Text>
              <Text style={styles.statValue}>
                {templateType === 'household' ? lowStock.length : `${prepProgress}%`}
              </Text>
              {templateType !== 'household' && (
                <Text style={styles.statSub}>{stats.prepDone}/{stats.prepTotal}</Text>
              )}
            </View>
          </View>

          <View style={styles.progressWrap}><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${prepProgress}%` }]} /></View></View>

          <Text style={styles.sectionTitle}>Modules</Text>
          <View style={styles.modulesRow}>
            <TouchableOpacity style={styles.moduleCard} onPress={() => navigation.navigate('Prep')}><View style={[styles.moduleIcon, { backgroundColor: '#4CAF5020' }]}><Ionicons name="checkbox-outline" size={24} color="#4CAF50" /></View><Text style={styles.moduleLabel}>Prep List</Text></TouchableOpacity>
            {showStock && <TouchableOpacity style={styles.moduleCard} onPress={() => navigation.navigate('Stock')}><View style={[styles.moduleIcon, { backgroundColor: '#2196F320' }]}><Ionicons name="cube-outline" size={24} color="#2196F3" /></View><Text style={styles.moduleLabel}>Stock</Text></TouchableOpacity>}
            {showOrders && <TouchableOpacity style={styles.moduleCard} onPress={() => navigation.navigate('Orders')}><View style={[styles.moduleIcon, { backgroundColor: colors.primary + '20' }]}><Ionicons name="receipt-outline" size={24} color={colors.primary} /></View><Text style={styles.moduleLabel}>Orders</Text></TouchableOpacity>}
          </View>

          {prepPreview.length > 0 ? (
            <>
              <View style={styles.rowBetween}><Text style={styles.sectionTitle}>Today's prep</Text><TouchableOpacity onPress={() => navigation.navigate('Prep')}><Text style={styles.seeAll}>See all</Text></TouchableOpacity></View>
              <View style={styles.prepList}>
                {prepPreview.map((item) => (
                  <View key={item.id} style={styles.prepRow}>
                    <TouchableOpacity onPress={() => quickTogglePrep(item.id, item.status)}><Ionicons name={statusIcon[item.status]} size={22} color={statusColor[item.status]} /></TouchableOpacity>
                    <TouchableOpacity style={{ flex: 1, marginLeft: 10 }} onPress={() => navigation.navigate('Prep')}><Text style={styles.prepTitle}>{item.title}</Text><Text style={styles.prepSection}>{item.section}</Text></TouchableOpacity>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyPreviewEmoji}>📋</Text>
              <Text style={styles.emptyPreviewTitle}>No prep tasks yet</Text>
              <Text style={styles.emptyPreviewSubtitle}>Add your first task in the Prep tab</Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { ...typography.bodyMedium, color: colors.textSecondary },
  workspaceName: { ...typography.titleLarge, color: colors.textPrimary },
  dateChip: { backgroundColor: colors.surfaceVariant, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  dateText: { ...typography.labelLarge, color: colors.textSecondary },
  alertBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.warningContainer, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16, gap: 8 },
  alertText: { ...typography.bodyMedium, color: colors.warning, flex: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  statCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, elevation: 2 },
  statCardLarge: { flex: 1.6 },
  statCardSmall: { flex: 1 },
  statLabel: { ...typography.labelSmall, color: colors.textTertiary, marginBottom: 4 },
  statValue: { ...typography.headlineMedium, color: colors.primary },
  statSub: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 2 },
  progressWrap: { marginBottom: 24 },
  progressTrack: { height: 4, backgroundColor: colors.outlineVariant, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  sectionTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  seeAll: { ...typography.labelLarge, color: colors.primary },
  modulesRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  moduleCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 14, alignItems: 'center', elevation: 2 },
  moduleIcon: { borderRadius: 12, padding: 10, marginBottom: 8 },
  moduleLabel: { ...typography.labelLarge, color: colors.textPrimary, textAlign: 'center' },
  prepList: { backgroundColor: colors.surface, borderRadius: 14, overflow: 'hidden', elevation: 2 },
  prepRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  prepTitle: { ...typography.bodyMedium, fontFamily: 'DMSans_500Medium', color: colors.textPrimary },
  prepSection: { ...typography.labelSmall, color: colors.textTertiary },
  emptyPreview: { alignItems: 'center', paddingVertical: 40, backgroundColor: colors.surface, borderRadius: 14, marginTop: 8 },
  emptyPreviewEmoji: { fontSize: 32, marginBottom: 8 },
  emptyPreviewTitle: { ...typography.bodyMedium, fontFamily: 'DMSans_500Medium', color: colors.textPrimary },
  emptyPreviewSubtitle: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 4 },
});