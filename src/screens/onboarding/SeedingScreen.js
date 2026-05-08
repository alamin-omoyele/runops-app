// FILE: src/screens/onboarding/SeedingScreen.js

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { TEMPLATES } from '../../constants/templates';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';

const STEPS = ['Creating your workspace…', 'Loading prep checklist…', 'Setting up stock tracker…', 'Finishing touches…'];

export default function SeedingScreen({ navigation, route }) {
  const { workspaceType, workspaceName } = route.params;
  const { user, setWorkspace } = useApp();
  const [stepIndex, setStepIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => { seedWorkspace(); }, []);

  async function seedWorkspace() {
    try {
      const template = TEMPLATES[workspaceType];

      setStepIndex(0);
      const { data: workspaceData, error: wsError } = await supabase.from('workspaces').insert({ user_id: user.id, name: workspaceName, type: workspaceType, order_products: template.orderProducts }).select().single();
      if (wsError) throw wsError;
      const workspaceId = workspaceData.id;

      setStepIndex(1);
      const prepRows = template.prepItems.map((item) => ({ workspace_id: workspaceId, section: item.section, title: item.title, sop_instructions: item.sop_instructions, quantity: item.quantity, unit: item.unit, order_index: item.order_index }));
      const { error: prepError } = await supabase.from('prep_items').insert(prepRows);
      if (prepError) throw prepError;

      setStepIndex(2);
      const stockRows = template.stockItems.map((item) => ({ workspace_id: workspaceId, name: item.name, unit: item.unit, current_quantity: item.current_quantity, threshold: item.threshold, daily_use_estimate: item.daily_use_estimate }));
      if (stockRows.length > 0) {
        const { error: stockError } = await supabase.from('stock_items').insert(stockRows);
        if (stockError) throw stockError;
      }

      setStepIndex(3);
      await new Promise((r) => setTimeout(r, 600));

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setWorkspace(workspaceData);
      navigation.replace('Main');
    } catch (err) {
      console.error('Seeding failed:', err);
      setErrorMsg('Something went wrong setting up your workspace. Please restart the app and try again.');
    }
  }

  return (
    <LinearGradient colors={[colors.primaryLight, colors.background]} style={styles.container}>
      <SafeAreaView style={styles.inner}>
        <Text style={styles.emoji}>⚙️</Text>
        <Text style={styles.title}>Setting things up</Text>
        <Text style={styles.step}>{STEPS[stepIndex]}</Text>
        <View style={styles.progressTrack}>
          {STEPS.map((_, i) => (<View key={i} style={[styles.dot, i <= stepIndex && styles.dotActive]} />))}
        </View>
        {errorMsg ? <View style={styles.errorBox}><Text style={styles.errorText}>{errorMsg}</Text></View> : <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 32 }} />}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emoji: { fontSize: 56, marginBottom: 16 },
  title: { ...typography.headlineMedium, textAlign: 'center', marginBottom: 12 },
  step: { ...typography.bodyLarge, color: colors.textSecondary, textAlign: 'center' },
  progressTrack: { flexDirection: 'row', gap: 8, marginTop: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.outline },
  dotActive: { backgroundColor: colors.primary, width: 24 },
  errorBox: { backgroundColor: colors.dangerContainer, borderRadius: 12, padding: 16, marginTop: 24 },
  errorText: { ...typography.bodyMedium, color: colors.danger, textAlign: 'center' },
});