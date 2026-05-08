// FILE: src/screens/PrepScreen.js - v1.1 WITH OFFLINE CACHING & EMPTY STATE

import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import OfflineIndicator from '../components/OfflineIndicator';
import { queueAction, isOnline, loadWithOffline } from '../services/offlineService';

function getToday() { return new Date().toISOString().split('T')[0]; }
function formatDate(date) { return new Date(date).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' }); }

export default function PrepScreen() {
  const { workspace } = useApp();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const today = getToday();

  const [sections, setSections] = useState([]);
  const [completions, setCompletions] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [history, setHistory] = useState([]);
  const [online, setOnline] = useState(true);

  const styles = useMemo(() => getStyles(colors), [colors]);

  useFocusEffect(
    useCallback(() => {
      if (workspace) {
        loadPrep();
        loadHistory();
        checkOnlineStatus();
      }
    }, [workspace])
  );

  async function checkOnlineStatus() {
    const status = await isOnline();
    setOnline(status);
  }

  async function loadPrep() {
    try {
      const fetchPrep = async () => {
        const [itemsRes, completionsRes] = await Promise.all([
          supabase.from('prep_items').select('*').eq('workspace_id', workspace.id).order('order_index', { ascending: true }),
          supabase.from('prep_completions').select('prep_item_id, status').eq('workspace_id', workspace.id).eq('date', today),
        ]);
        const compMap = {};
        (completionsRes.data || []).forEach((c) => { compMap[c.prep_item_id] = c.status; });
        const grouped = {};
        (itemsRes.data || []).forEach((item) => { if (!grouped[item.section]) grouped[item.section] = []; grouped[item.section].push(item); });
        return { grouped, compMap };
      };

      const result = await loadWithOffline(`prep_${workspace.id}_${today}`, fetchPrep);
      if (result) {
        setSections(Object.entries(result.grouped).map(([title, data]) => ({ title, data })));
        setCompletions(result.compMap);
      }
    } catch (err) { console.error('PrepScreen load error:', err); } finally { setLoading(false); }
  }

  async function loadHistory() {
    try {
      const dates = [];
      for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dates.push(date.toISOString().split('T')[0]);
      }

      const fetchHistory = async () => {
        const { data: completionsData } = await supabase.from('prep_completions').select('prep_item_id, status, date').eq('workspace_id', workspace.id).in('date', dates);
        const { data: prepItems } = await supabase.from('prep_items').select('id').eq('workspace_id', workspace.id);
        const totalTasks = prepItems?.length || 1;
        const historyMap = {};
        dates.forEach(date => { historyMap[date] = { done: 0, total: totalTasks }; });
        (completionsData || []).forEach(c => { if (historyMap[c.date] && c.status === 'done') historyMap[c.date].done++; });
        return dates.map(date => ({ date, displayDate: formatDate(date), done: historyMap[date].done, percent: Math.round((historyMap[date].done / totalTasks) * 100) }));
      };

      const historyList = await loadWithOffline(`prep_history_${workspace.id}`, fetchHistory);
      if (historyList) setHistory(historyList);
    } catch (err) { console.error('History load error:', err); }
  }

  async function markItem(itemId, status) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCompletions((prev) => ({ ...prev, [itemId]: status }));

    const action = { type: 'MARK_PREP_COMPLETION', data: { prep_item_id: itemId, workspace_id: workspace.id, date: today, status } };
    const connected = await isOnline();
    
    if (connected) {
      const { error } = await supabase.from('prep_completions').upsert(action.data, { onConflict: 'prep_item_id,date' });
      if (error) { console.error('Failed to mark item:', error); setCompletions((prev) => { const p = { ...prev }; delete p[itemId]; return p; }); }
      else { loadHistory(); }
    } else {
      await queueAction(action);
    }
  }

  async function onRefresh() { setRefreshing(true); await Promise.all([loadPrep(), loadHistory()]); setRefreshing(false); }

  const allItems = sections.flatMap((s) => s.data);
  const doneCount = allItems.filter((i) => completions[i.id] === 'done').length;
  const skipCount = allItems.filter((i) => completions[i.id] === 'skipped').length;
  const progress = allItems.length > 0 ? Math.round(((doneCount + skipCount) / allItems.length) * 100) : 0;

  if (loading && !refreshing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <OfflineIndicator />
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
            <Text style={styles.title}>Prep</Text>
            <Text style={styles.date}>{new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('EditPrep', {})}>
            <Ionicons name="add-circle-outline" size={28} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {allItems.length > 0 ? (
          <>
            <View style={styles.progressContainer}>
              <View style={styles.statsRow}>
                <View style={styles.statItem}><Text style={[styles.statNumber, { color: colors.success }]}>{doneCount}</Text><Text style={styles.statLabel}>Done</Text></View>
                <View style={styles.statItem}><Text style={[styles.statNumber, { color: colors.warning }]}>{skipCount}</Text><Text style={styles.statLabel}>Skip</Text></View>
                <View style={styles.statItem}><Text style={[styles.statNumber, { color: colors.textTertiary }]}>{allItems.length - doneCount - skipCount}</Text><Text style={styles.statLabel}>Left</Text></View>
              </View>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
            </View>
          </>
        ) : null}

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📝</Text>
              <Text style={styles.emptyTitle}>No prep tasks yet</Text>
              <Text style={styles.emptySubtitle}>Tap the + button to create your first task.</Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{section.title}</Text></View>
          )}
          renderItem={({ item }) => {
            const status = completions[item.id] || 'pending';
            const isDone = status === 'done';
            const isSkipped = status === 'skipped';
            return (
              <TouchableOpacity style={[styles.itemCard, isDone && styles.itemDone, isSkipped && styles.itemSkipped]} onPress={() => navigation.navigate('StepDetail', { item, status })} activeOpacity={0.7}>
                <View style={styles.itemMain}>
                  <View style={styles.itemLeft}>
                    <Text style={[styles.itemTitle, (isDone || isSkipped) && styles.itemTitleFaded]}>{item.title}</Text>
                    {item.quantity && <Text style={styles.itemQty}>{item.quantity} {item.unit}</Text>}
                  </View>
                  <View style={styles.itemRight}>
                    <TouchableOpacity onPress={() => navigation.navigate('EditPrep', { item })} style={styles.editItemBtn}>
                      <Ionicons name="create-outline" size={18} color={colors.textTertiary} />
                    </TouchableOpacity>
                    <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                  </View>
                </View>
                <View style={styles.itemActions}>
                  <TouchableOpacity style={[styles.actionBtn, isDone && styles.actionBtnDone]} onPress={() => markItem(item.id, isDone ? 'pending' : 'done')}>
                    <Ionicons name={isDone ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={isDone ? colors.success : colors.textTertiary} />
                    <Text style={[styles.actionBtnText, isDone && { color: colors.success }]}>Done</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, isSkipped && styles.actionBtnSkipped]} onPress={() => markItem(item.id, isSkipped ? 'pending' : 'skipped')}>
                    <Ionicons name={isSkipped ? 'arrow-forward-circle' : 'arrow-forward-circle-outline'} size={18} color={isSkipped ? colors.warning : colors.textTertiary} />
                    <Text style={[styles.actionBtnText, isSkipped && { color: colors.warning }]}>Skip</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
          ListFooterComponent={
            allItems.length > 0 ? (
              <View style={styles.historySection}>
                <Text style={styles.historyTitle}>Last 7 days</Text>
                {history.map((day, idx) => (
                  <View key={idx} style={styles.historyRow}>
                    <Text style={styles.historyDate}>{day.displayDate}</Text>
                    <View style={styles.historyBar}><View style={[styles.historyFill, { width: `${day.percent}%` }]} /></View>
                    <Text style={styles.historyPercent}>{day.percent}%</Text>
                  </View>
                ))}
              </View>
            ) : null
          }
        />
      </SafeAreaView>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  title: { ...typography.titleLarge, color: colors.textPrimary },
  date: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 2 },
  progressContainer: { paddingHorizontal: 20, paddingVertical: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  statItem: { alignItems: 'center' },
  statNumber: { ...typography.headlineMedium, fontSize: 28 },
  statLabel: { ...typography.labelSmall, color: colors.textTertiary },
  progressTrack: { height: 4, backgroundColor: colors.outlineVariant, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  listContent: { padding: 16, paddingBottom: 32 },
  sectionHeader: { marginTop: 16, marginBottom: 6 },
  sectionTitle: { ...typography.labelSmall, color: colors.textTertiary, paddingHorizontal: 4 },
  itemCard: { backgroundColor: colors.surface, borderRadius: 14, marginBottom: 8, overflow: 'hidden', elevation: 2 },
  itemDone: { opacity: 0.7 },
  itemSkipped: { opacity: 0.5 },
  itemMain: { flexDirection: 'row', alignItems: 'center', padding: 14, paddingBottom: 8 },
  itemLeft: { flex: 1 },
  itemRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editItemBtn: { padding: 4 },
  itemTitle: { ...typography.bodyLarge, fontFamily: 'DMSans_500Medium', color: colors.textPrimary },
  itemTitleFaded: { color: colors.textTertiary },
  itemQty: { ...typography.labelLarge, color: colors.primary, marginTop: 2 },
  itemActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.outlineVariant },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 4 },
  actionBtnDone: { backgroundColor: colors.successContainer },
  actionBtnSkipped: { backgroundColor: colors.warningContainer },
  actionBtnText: { ...typography.labelLarge, color: colors.textTertiary },
  historySection: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.outlineVariant },
  historyTitle: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  historyDate: { width: 45, ...typography.bodyMedium, color: colors.textSecondary },
  historyBar: { flex: 1, height: 6, backgroundColor: colors.outlineVariant, borderRadius: 3, overflow: 'hidden' },
  historyFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  historyPercent: { width: 40, ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingTop: 80, paddingBottom: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 6 },
  emptySubtitle: { ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'center' },
});