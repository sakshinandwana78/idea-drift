import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Pressable, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../auth/AuthContext';
import { listenUserFavorites, type Idea, setFavorite } from '../services/ideasService';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<RootStackParamList, 'Favorites'>;

export const FavoritesScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = listenUserFavorites(user.uid, setIdeas);
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  const formatRelativeTime = (ms: number) => {
    const diff = Date.now() - ms;
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  };

  const favoritesList = useMemo(() => ideas, [ideas]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: '#f3f5ff', paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {!user?.uid ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>Login to view favorites.</Text>
        </View>
      ) : favoritesList.length === 0 ? (
        <View style={styles.emptyState}>
          <Image
            source={require('../../assets/Mind map-pana (1).png')}
            style={styles.emptyIllustration}
          />
          <Text style={styles.emptyText}>No favorite ideas yet.</Text>
        </View>
      ) : (
        <View style={[styles.listCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
          <ScrollView contentContainerStyle={styles.listContent}>
            {favoritesList.map((item) => {
              const title = item.title?.trim() || item.text?.trim() || 'Untitled';
              const created = formatRelativeTime(item.createdAt);
              return (
                <View key={item.id} style={[styles.itemCard, { borderColor: theme.colors.borderSubtle }]}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('IdeaDetail' as any, { id: item.id })}
                    style={styles.itemLeft}
                  >
                    <View style={styles.textWrap}>
                      <Text style={[styles.itemTitle, { color: theme.colors.textPrimary }]} numberOfLines={1}>{title}</Text>
                      <Text style={[styles.itemMeta, { color: theme.colors.textSecondary }]}>
                        {(item.priority === 'high' ? 'High' : item.priority === 'med' ? 'Medium' : item.priority === 'low' ? 'Low' : '—')} • {created}
                      </Text>
                    </View>
                  </Pressable>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => {
                        if (!user?.uid) return;
                        setFavorite(user.uid, item.id, false).then(() => {
                          Toast.show({ type: 'success', text1: 'Removed from favorites' });
                        });
                      }}
                      style={styles.smallBtn}
                    >
                      <Feather name="star" size={14} color="#F59E0B" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => navigation.navigate('IdeaDetail' as any, { id: item.id })}
                      style={[styles.smallBtn, { marginLeft: 8 }]}
                    >
                      <LinearGradient colors={['#3B82F6', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 }}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>Detail</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => navigation.navigate('IdeaDetail' as any, { id: item.id })}
                      style={[styles.smallBtn, { marginLeft: 8, backgroundColor: '#F8FAFC' }]}
                    >
                      <Feather name="edit-2" size={14} color="#6366F6" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 20, fontWeight: '900', marginBottom: 12 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
 emptyIllustration: { width: 280, height: 280, marginBottom: 10, resizeMode: 'contain' },
  emptyText: { fontSize: 18, fontWeight: '500', color: '#6B7280',marginBottom:60, textAlign: 'center', lineHeight: 24, maxWidth: 280 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 48 },
  // emptyIllustration: { width: 280, height: 280, marginBottom: 0, resizeMode: 'contain' },
  // emptyText: { fontSize: 20,marginBottom:60, fontWeight: '400', color: '#6B7280', textAlign: 'center', lineHeight: 24, maxWidth: 280 },
  listCard: {
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  listContent: { paddingBottom: 20 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    marginVertical: 6,
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  textWrap: { flex: 1 },
  itemTitle: { fontSize: 14, fontWeight: '800' },
  itemMeta: { fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  smallBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
});
