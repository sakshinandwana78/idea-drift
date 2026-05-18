import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AIResurfaceDetail'>;

export const AIResurfaceDetailScreen = ({ route, navigation }: Props) => {
  const { title, category, notes } = route.params || { title: '', category: 'General', notes: '' };

  const getAIPlan = (cat: string): string[] => {
    const plans: Record<string, string[]> = {
      General: ['📋 Market research', '🎯 Goal setting', '📈 Action plan'],
      Design: ['🎨 Moodboard creation', '📐 Wireframes', '🎨 UI design'],
      Product: ['📋 Feature prioritization', '👥 User interviews', '🎯 MVP roadmap'],
      Marketing: ['📣 Audience targeting', '📅 Content calendar', '💰 Budget plan'],
      Tech: ['⚙️ Tech stack selection', '🏗️ Architecture', '🚀 Development plan'],
      Growth: ['📈 Acquisition channels', '🔄 Retention strategy', '💰 Monetization'],
      UX: ['🎨 Color psychology', '📱 Navigation flow', '⚡ CTA optimization'],
      Content: ['📝 Content pillars', '🎬 Production schedule', '📊 Distribution'],
      Finance: ['💰 Revenue model', '📊 Cost analysis', '⚖️ Pricing strategy'],
      Operations: ['📋 Process mapping', '👥 Team structure', '📈 KPI tracking'],
    };
    return plans[cat] || ['📋 Detailed execution plan'];
  };

  const aiPlan = getAIPlan(category);
  const autoTags = [`#${category}`, '#AIEnhanced', '#IdeaDrift'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>✨ AI Idea Enhancer</Text>
        <Text style={styles.subtitle}>Enhanced plan for "{title}"</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📝 Original Idea</Text>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{category}</Text>
        </View>
        <Text style={styles.originalNotes}>{notes || 'No additional notes'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎯 AI Execution Plan</Text>
        {aiPlan.map((step, index) => (
          <View key={`plan-${index}`} style={styles.planStep}>
            <Text style={styles.planNumber}>{index + 1}.</Text>
            <Text style={styles.planText}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🏷️ Auto Tags</Text>
        <View style={styles.tagsContainer}>
          {autoTags.map((tag, index) => (
            <View key={`tag-${index}`} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={() => Alert.alert('Saved', 'Enhanced idea saved (mock)')}
          activeOpacity={0.9}
        >
          <Text style={styles.saveButtonText}>💾 Save Enhanced Idea</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.9}>
          <Text style={styles.backButtonText}>✕ Edit Original</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
  header: { marginBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#1E293B' },
  subtitle: { fontSize: 16, color: '#64748B', marginTop: 4 },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B', marginBottom: 12 },
  categoryBadge: { backgroundColor: '#8B5CF6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  categoryText: { color: '#FFFFFF', fontWeight: '600' },
  originalNotes: { marginTop: 10, fontSize: 16, color: '#334155', lineHeight: 22 },
  planStep: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-start' },
  planNumber: { fontSize: 16, fontWeight: '800', color: '#8B5CF6', width: 24, marginRight: 8 },
  planText: { flex: 1, fontSize: 16, color: '#334155', lineHeight: 22 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: 14, color: '#475569' },
  actions: { marginTop: 24 },
  saveButton: { backgroundColor: '#10B981', paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginBottom: 12, elevation: 3 },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  backButton: { backgroundColor: '#CBD5E1', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  backButtonText: { color: '#1E293B', fontSize: 16, fontWeight: '700' },
});

