import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Pressable, Share, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../auth/AuthContext';
import * as IdeasService from '../services/ideasService';

type Props = NativeStackScreenProps<RootStackParamList, 'MainTabs'>;
type Idea = IdeasService.Idea;

export const AchievedScreen = ({ navigation }: any) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = IdeasService.listenUserCompleted(user.uid, setIdeas);                 
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  const formatDate = (ms?: number) => {
    if (!ms) return '';
    try {
      return new Date(ms).toLocaleString();
    } catch {
      return '';
    }
  };

  const list = useMemo(() => ideas, [ideas]);

  const handleShare = async (item: Idea) => {
    const title = item.title?.trim() || 'Idea';
    const desc = item.description?.trim() || item.text?.trim() || '';
    const content = `${title}${desc ? ` — ${desc}` : ''}`;
    try {
      await Share.share({ message: content });
    } catch {}
  };

  const handleFavorite = async (item: Idea) => {
    if (!user?.uid) return;
    await IdeasService.setFavorite(user.uid, item.id, !item.favorite);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: '#f3f5ff', paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {!user?.uid ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>Login to view achieved ideas.</Text>
        </View>
      ) : list.length === 0 ? (
        <View style={styles.emptyState}>
          <Image
            source={require('../../assets/Winners-cuate.png')}
            style={styles.emptyIllustration}
          />
          <Text style={styles.emptyText}>No ideas achieved yet.</Text>
        </View>
      ) : (
        <View style={[styles.listCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
          <ScrollView contentContainerStyle={styles.listContent}>
            {list.map((item) => {
              const title = item.title?.trim() || item.text?.trim() || 'Untitled';
              const completedAt = (item as any).completedAt || item.updatedAt || item.createdAt;
              return (
                <View key={item.id} style={[styles.itemCard, { borderColor: theme.colors.borderSubtle }]}>
                  <LinearGradient
                    colors={['rgba(16,185,129,0.05)', 'rgba(34,197,94,0.05)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.itemOverlay}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('IdeaDetail' as any, { id: item.id })}
                    style={styles.itemLeft}
                  >
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>✓ ACHIEVED</Text>
                    </View>
                    <View style={styles.textWrap}>
                      <Text style={[styles.itemTitle, { color: theme.colors.textPrimary }]} numberOfLines={1}>{title}</Text>
                      <Text style={[styles.itemMeta, { color: '#0F766E' }]}>
                        {formatDate(completedAt)}
                      </Text>
                    </View>
                  </Pressable>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => handleFavorite(item)}
                      style={[styles.smallBtn, { backgroundColor: '#F8FAFC' }]}
                    >
                      <Feather name={item.favorite ? 'star' : 'star'} size={14} color={item.favorite ? '#F59E0B' : '#0F766E'} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => handleShare(item)}
                      style={[styles.smallBtn, { marginLeft: 8 }]}
                    >
                      <Feather name="share" size={14} color="#0F766E" />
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
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 48 },
  emptyIllustration: { width: 280, height: 280, marginBottom: 0, resizeMode: 'contain' },
  emptyText: { fontSize: 18, fontWeight: '500', color: '#6B7280',marginBottom:60, textAlign: 'center', lineHeight: 24, maxWidth: 280 },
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    marginVertical: 6,
    minHeight: 45,
    overflow: 'hidden',
  },
  itemOverlay: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
  itemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E6FFF5',
    borderColor: '#10B981',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  badgeText: { color: '#065F46', fontWeight: '700', fontSize: 11 },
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
