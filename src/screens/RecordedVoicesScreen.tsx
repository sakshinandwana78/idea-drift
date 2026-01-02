import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAppState } from '../state/AppState';
import { Audio } from 'expo-av';
import { Feather } from '@expo/vector-icons';

// RecordedVoicesScreen filters ideas with audioUri and controls playback with expo-av
export const RecordedVoicesScreen = () => {
  const { theme } = useTheme();
  const { ideas, deleteIdea } = useAppState();
  const voiceIdeas = useMemo(() => ideas.filter(i => Boolean(i.audioUri)), [ideas]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const soundRef = useRef<Audio.Sound | null>(null);

  const cleanupSound = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }
    setIsPlaying(false);
    setActiveId(null);
  }, []);

  const playFor = useCallback(async (id: string, uri: string) => {
    if (soundRef.current) {
      await cleanupSound();
    }
    try {
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      soundRef.current = sound;
      setActiveId(id);
      setIsPlaying(true);
      sound.setOnPlaybackStatusUpdate(status => {
        if ('isLoaded' in status && status.isLoaded) {
          const playing = Boolean(status.isPlaying);
          setIsPlaying(playing);
          if (status.didJustFinish) {
            setIsPlaying(false);
            setActiveId(null);
          }
        }
      });
    } catch {
      setIsPlaying(false);
      setActiveId(null);
    }
  }, [cleanupSound]);

  const pause = useCallback(async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
      }
      setIsPlaying(false);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const deleteWithCleanup = useCallback(
    async (id: string) => {
      if (activeId === id) {
        try {
          await soundRef.current?.stopAsync();
        } catch {}
        try {
          await soundRef.current?.unloadAsync();
        } catch {}
        soundRef.current = null;
        setActiveId(null);
        setIsPlaying(false);
      }
      deleteIdea(id);
    },
    [activeId, deleteIdea]
  );

  useEffect(() => {
    return () => {
      cleanupSound();
    };
  }, [cleanupSound]);

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Recorded voices</Text>
      {voiceIdeas.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ color: theme.colors.textSecondary }}>No voice notes saved yet.</Text>
        </View>
      ) : (
        voiceIdeas.map(item => {
          const id = item.id;
          const uri = item.audioUri!;
          const title = item.text?.trim() || 'Voice note';
          const ago = daysAgo(item.createdAt);
          const isActive = activeId === id && isPlaying;
          return (
            <View
              key={id}
              style={[
                styles.row,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.borderSubtle,
                  shadowColor: theme.colors.fabShadow,
                },
              ]}
            >
              <View style={styles.rowTextWrap}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Feather name="mic" size={16} color={theme.colors.primary} />
                  <Text
                    style={[styles.rowTitle, { color: theme.colors.textPrimary, marginLeft: 6 }]}
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                </View>
                <Text style={[styles.rowMeta, { color: theme.colors.textSecondary }]}>
                  Saved {ago} days ago
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isActive ? 'Pause' : 'Play'}
                  onPress={() => {
                    if (isActive) pause();
                    else playFor(id, uri);
                  }}
                  style={styles.iconBtn}
                >
                  <Feather name={isActive ? 'pause' : 'play'} size={20} color={theme.colors.textPrimary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete recording"
                  onPress={() => {
                    Alert.alert(
                      'Delete recording',
                      'Are you sure you want to delete this recording?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => {
                            // fire and forget cleanup + delete
                            deleteWithCleanup(id);
                          },
                        },
                      ]
                    );
                  }}
                  style={styles.iconBtn}
                >
                  <Feather name="trash-2" size={20} color={theme.colors.danger} />
                </Pressable>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
};

const daysAgo = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 8,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  row: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  rowTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rowMeta: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    marginLeft: 4,
  },
});
