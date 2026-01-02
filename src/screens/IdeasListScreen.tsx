import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { IdeasStackParamList } from '../navigation/types';
import { useAuth } from '../auth/AuthContext';
import { listenUserIdeas, type Idea } from '../services/ideasService';
import { Audio } from 'expo-av';

type Props = NativeStackScreenProps<IdeasStackParamList, 'IdeasTabs'>;

export const IdeasListScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [activeTab, setActiveTab] = useState<'text' | 'recording'>('text');
  const soundRef = useRef<Audio.Sound | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = listenUserIdeas(user.uid, setIdeas);
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  const textIdeas = useMemo(() => ideas.filter(i => Boolean(i.text)), [ideas]);
  const recordingIdeas = useMemo(() => ideas.filter(i => Boolean(i.audioUrl)), [ideas]);

  const playRecording = useCallback(async (id: string, uri: string) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        setIsPlaying(false);
        setActiveId(null);
      }
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      soundRef.current = sound;
      setActiveId(id);
      setIsPlaying(true);
      sound.setOnPlaybackStatusUpdate((status) => {
        if ('isLoaded' in status && status.isLoaded) {
          if (status.didJustFinish) {
            setIsPlaying(false);
            setActiveId(null);
          } else {
            setIsPlaying(Boolean(status.isPlaying));
          }
        }
      });
    } catch {
      setIsPlaying(false);
      setActiveId(null);
    }
  }, []);

  const pauseRecording = useCallback(async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
      }
      setIsPlaying(false);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      const cleanup = async () => {
        try {
          await soundRef.current?.unloadAsync();
        } catch {}
        soundRef.current = null;
        setActiveId(null);
        setIsPlaying(false);
      };
      cleanup();
    };
  }, []);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Ideas</Text>

      {/* Ideas tab now separates text ideas and recordings into two lists */}
      <View style={styles.segmentRow}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setActiveTab('text')}
          style={[
            styles.segmentBtn,
            { backgroundColor: activeTab === 'text' ? '#544CD8' : '#E4ECF8' },
          ]}
        >
          <Text style={[styles.segmentLabel, { color: activeTab === 'text' ? '#FFFFFF' : '#1A1B2F' }]}>
            Text
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setActiveTab('recording')}
          style={[
            styles.segmentBtn,
            { backgroundColor: activeTab === 'recording' ? '#544CD8' : '#E4ECF8' },
          ]}
        >
          <Text style={[styles.segmentLabel, { color: activeTab === 'recording' ? '#FFFFFF' : '#1A1B2F' }]}>
            Recording
          </Text>
        </TouchableOpacity>
      </View>

      {!user?.uid ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>Login to view ideas.</Text>
        </View>
      ) : (activeTab === 'text' ? textIdeas.length === 0 : recordingIdeas.length === 0) ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>
            {activeTab === 'text' ? 'No text ideas yet.' : 'No recordings yet.'}
          </Text>
        </View>
      ) : (
        activeTab === 'text' ? (
          <FlatList
            data={textIdeas}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const title = item.text?.trim() || 'Untitled';
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('IdeaDetail', { id: item.id })}
                  style={[
                    styles.card,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle, shadowColor: theme.colors.fabShadow },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]} numberOfLines={2}>
                      {title}
                    </Text>
                    {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.thumb} /> : null}
                  </View>
                  <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </Pressable>
              );
            }}
          />
        ) : (
          <FlatList
            data={recordingIdeas}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const title = item.text?.trim() || new Date(item.createdAt).toLocaleString();
              const isActive = activeId === item.id && isPlaying;
              return (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle, shadowColor: theme.colors.fabShadow },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]} numberOfLines={2}>
                      {title}
                    </Text>
                    {item.audioUrl ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => {
                          if (isActive) {
                            pauseRecording();
                          } else {
                            playRecording(item.id, item.audioUrl!);
                          }
                        }}
                        style={styles.playBtn}
                      >
                        <Feather name={isActive ? 'pause' : 'play'} size={18} color="#544CD8" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
              );
            }}
          />
        )
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    paddingTop: 8,
    marginBottom: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  segmentBtn: {
    minWidth: 120,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
  segmentLabel: { fontSize: 14, fontWeight: '700' },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  listContent: {
    paddingBottom: 24,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowOpacity: 0.10,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    },
  cardMeta: {
    fontSize: 12,
    fontWeight: '500',
    paddingTop: 4,
  },
  thumb: { width: 40, height: 40, borderRadius: 8, marginLeft: 8 },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E4ECF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
