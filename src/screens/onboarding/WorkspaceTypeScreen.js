// FILE: src/screens/onboarding/WorkspaceTypeScreen.js

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { WORKSPACE_TYPES } from '../../constants/templates';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';

export default function WorkspaceTypeScreen({ navigation }) {
  const [selected, setSelected] = useState(null);

  function handleSelect(id) {
    Haptics.selectionAsync();
    setSelected(id);
  }

  function handleNext() {
    if (!selected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('WorkspaceName', { workspaceType: selected });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>What do you run?</Text>
          <Text style={styles.subtitle}>We'll load a template tailored to your context.</Text>
        </View>

        <FlatList
          data={WORKSPACE_TYPES}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <TouchableOpacity style={[styles.card, selected === item.id && styles.cardSelected]} onPress={() => handleSelect(item.id)} activeOpacity={0.8}>
              <Text style={styles.cardEmoji}>{item.emoji}</Text>
              <Text style={[styles.cardLabel, selected === item.id && styles.cardLabelSelected]}>{item.label}</Text>
              <Text style={styles.cardDesc}>{item.description}</Text>
              {selected === item.id && <View style={styles.checkmark}><Text style={{ color: colors.textOnPrimary, fontSize: 11 }}>✓</Text></View>}
            </TouchableOpacity>
          )}
        />

        <TouchableOpacity style={[styles.nextButton, !selected && styles.nextButtonDisabled]} onPress={handleNext} disabled={!selected} activeOpacity={0.85}>
          <Text style={styles.nextButtonText}>Continue →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 24 },
  header: { marginBottom: 24 },
  title: { ...typography.headlineMedium, marginBottom: 8 },
  subtitle: { ...typography.bodyMedium, color: colors.textSecondary, lineHeight: 22 },
  grid: { paddingBottom: 24 },
  row: { gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 2, borderColor: colors.outline, position: 'relative' },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  cardEmoji: { fontSize: 28, marginBottom: 8 },
  cardLabel: { ...typography.titleMedium, marginBottom: 4 },
  cardLabelSelected: { color: colors.primary },
  cardDesc: { ...typography.bodyMedium, color: colors.textSecondary, fontSize: 12 },
  checkmark: { position: 'absolute', top: 10, right: 10, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  nextButton: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 'auto' },
  nextButtonDisabled: { opacity: 0.4 },
  nextButtonText: { ...typography.titleMedium, color: colors.textOnPrimary },
});