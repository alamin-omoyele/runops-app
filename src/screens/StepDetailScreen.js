// FILE: src/screens/StepDetailScreen.js

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline } from '../services/offlineService';

function getToday() { return new Date().toISOString().split('T')[0]; }

export default function StepDetailScreen({ navigation, route }) {
  const { item, status: initialStatus } = route.params;
  const { workspace } = useApp();
  const { colors } = useTheme();
  const today = getToday();
  const [status, setStatus] = useState(initialStatus || 'pending');

  async function markAs(newStatus) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const action = {
      type: 'MARK_PREP_COMPLETION',
      data: { prep_item_id: item.id, workspace_id: workspace.id, date: today, status: newStatus },
    };
    
    const online = await isOnline();
    
    if (online) {
      const { error } = await supabase.from('prep_completions').upsert(action.data, { 
        onConflict: 'prep_item_id,date' 
      });
      if (!error) { 
        setStatus(newStatus); 
        setTimeout(() => navigation.goBack(), 400); 
      }
    } else {
      await queueAction(action);
      setStatus(newStatus);
      setTimeout(() => navigation.goBack(), 400);
    }
  }

  const statusColor = { done: colors.success, skipped: colors.warning, pending: colors.textTertiary };
  const statusLabel = { done: 'Done', skipped: 'Skipped', pending: 'Pending' };
  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={[styles.statusBadge, { backgroundColor: statusColor[status] + '20' }]}>
          <Text style={[styles.statusText, { color: statusColor[status] }]}>{statusLabel[status]}</Text>
        </View>
      </View>
      
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.section}>{item.section}</Text>
        <Text style={styles.title}>{item.title}</Text>
        
        {item.quantity ? (
          <View style={styles.qtyCard}>
            <Ionicons name="scale-outline" size={18} color={colors.primary} />
            <Text style={styles.qtyText}>
              Quantity: <Text style={styles.qtyValue}>{item.quantity} {item.unit}</Text>
            </Text>
          </View>
        ) : null}
        
        {item.sop_instructions ? (
          <View style={styles.sopCard}>
            <Text style={styles.sopLabel}>Instructions</Text>
            <Text style={styles.sopText}>{item.sop_instructions}</Text>
          </View>
        ) : (
          <View style={styles.sopCard}>
            <Text style={styles.sopText}>No instructions added yet for this step.</Text>
          </View>
        )}
      </ScrollView>
      
      <View style={styles.actions}>
        <TouchableOpacity 
          style={[styles.btn, styles.btnSkip, status === 'skipped' && styles.btnActiveSkip]} 
          onPress={() => markAs(status === 'skipped' ? 'pending' : 'skipped')}
        >
          <Ionicons name="arrow-forward-circle-outline" size={20} color={status === 'skipped' ? colors.warning : colors.textSecondary} />
          <Text style={[styles.btnText, status === 'skipped' && { color: colors.warning }]}>
            {status === 'skipped' ? 'Undo Skip' : 'Skip'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.btn, styles.btnDone, status === 'done' && styles.btnActiveDone]} 
          onPress={() => markAs(status === 'done' ? 'pending' : 'done')}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.textOnPrimary} />
          <Text style={[styles.btnText, { color: colors.textOnPrimary }]}>
            {status === 'done' ? 'Mark Undone' : 'Mark Done'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingTop: 12, 
    paddingBottom: 8 
  },
  statusBadge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  statusText: { ...typography.labelLarge },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  section: { ...typography.labelSmall, color: colors.textTertiary, marginBottom: 8 },
  title: { ...typography.headlineMedium, color: colors.textPrimary, marginBottom: 20 },
  qtyCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    backgroundColor: colors.primaryLight, 
    borderRadius: 12, 
    padding: 14, 
    marginBottom: 16 
  },
  qtyText: { ...typography.bodyLarge, color: colors.textPrimary },
  qtyValue: { fontFamily: 'DMSans_700Bold', color: colors.primary },
  sopCard: { 
    backgroundColor: colors.surface, 
    borderRadius: 14, 
    padding: 16, 
    elevation: 2 
  },
  sopLabel: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 10 },
  sopText: { ...typography.bodyLarge, color: colors.textPrimary, lineHeight: 26 },
  actions: { 
    flexDirection: 'row', 
    gap: 12, 
    padding: 20, 
    borderTopWidth: 1, 
    borderTopColor: colors.outline 
  },
  btn: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 6, 
    paddingVertical: 14, 
    borderRadius: 14 
  },
  btnSkip: { backgroundColor: colors.surfaceVariant },
  btnActiveSkip: { backgroundColor: colors.warningContainer },
  btnDone: { backgroundColor: colors.primary },
  btnActiveDone: { backgroundColor: colors.success },
  btnText: { ...typography.titleMedium, color: colors.textPrimary },
});