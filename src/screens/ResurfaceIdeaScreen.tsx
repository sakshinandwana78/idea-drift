import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, ScrollView, Platform } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_ENDPOINTS } from '../../constants/apiConfig';

type Props = NativeStackScreenProps<RootStackParamList, 'ResurfaceIdea'>;

export const ResurfaceIdeaScreen = ({ route }: Props) => {
  const { theme } = useTheme();
  const { ideaText, ideaCategory } = route.params;
  const [plan, setPlan] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchAIPlan();
  }, []);

 

  const fetchAIPlan = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.RESURFACE_IDEA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ideaText, category: ideaCategory }),
      });
      const data = await response.json();
      if (data?.success && Array.isArray(data.plan) && data.plan.length > 0) {
        setPlan(data.plan);
      } else {
        setPlan(['No action plan generated']);
      }
    } catch (error) {
      setPlan(['Network error - check backend server']);
      Alert.alert('Error', 'Backend server not reachable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={{ backgroundColor: '#f1f5f9', padding: 20, borderRadius: 16, marginBottom: 25, alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#475569', textAlign: 'center' }}>
            💡 Idea: "{ideaText}"
          </Text>
          <Text style={{ fontSize: 16, color: '#64748b', marginTop: 5 }}>
            Category: {ideaCategory}
          </Text>
        </View>

        {loading ? (
          <View style={{ alignItems: 'center', padding: 50 }}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={{ marginTop: 15, fontSize: 16 }}>Generating AI Action Plan...</Text>
          </View>
        ) : (
          <View style={{ marginBottom: 40, padding: 25, backgroundColor: '#f8fafc', borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 12, maxHeight: 450 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 30, color: '#1e293b', backgroundColor: '#e2e8f0', paddingVertical: 15, paddingHorizontal: 25, borderRadius: 20 }}>
              🎯 AI Action Plan Ready!
            </Text>
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 350 }}>
              {plan.map((p, i) => (
                <View key={`p-${i}`} style={{ flexDirection: 'row', backgroundColor: 'white', marginBottom: 16, padding: 22, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 6, alignItems: 'center' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center', marginRight: 18 }}>
                    <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 20 }}>{i + 1}</Text>
                  </View>
                  <Text style={{ fontSize: 17, color: '#334155', flex: 1, lineHeight: 26 }}>{p}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
});
