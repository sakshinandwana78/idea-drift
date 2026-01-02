import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { listenVoiceIdeas, deleteVoiceIdea } from '../services/ideasService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { IdeasStackParamList } from '../navigation/types';
import { Audio } from 'expo-av';
import { Feather } from '@expo/vector-icons';

type Props = NativeStackScreenProps<IdeasStackParamList, 'SavedRecordings'>;

export const SavedRecordingsScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [voices, setVoices] = useState<Array<{ id: string; audioUrl: string; durationMs?: number; createdAt: number }>>([]);
  const soundRef = useRef<Audio.Sound | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = listenVoiceIdeas(user.uid, setVoices);
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  const recordingIdeas = useMemo(() => voices, [voices]);

  const playFor = useCallback(async (id: string, uri: string) => {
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
  }, []);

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
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Saved recordings</Text>
      {!user?.uid ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>Login to view recordings.</Text>
        </View>
      ) : recordingIdeas.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>No recordings yet.</Text>
        </View>
      ) : (
        <FlatList
          data={recordingIdeas}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const title = `Recording – ${new Date(item.createdAt).toLocaleString()}`;
            const isActive = activeId === item.id && isPlaying;
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: '#ffffff', borderColor: theme.colors.borderSubtle, shadowColor: theme.colors.fabShadow },
                ]}
              >
                <View style={styles.rowTop}>
                  <Text style={[styles.cardTitle, { color: '#000000' }]} numberOfLines={2}>
                    {title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => {
                        if (!item.audioUrl) return;
                        if (isActive) {
                          pause();
                        } else {
                          playFor(item.id, item.audioUrl);
                        }
                      }}
                      style={styles.playBtn}
                    >
                      <Feather name={isActive ? 'pause' : 'play'} size={18} color="#000000" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => deleteVoiceIdea(item.id)}
                      style={[styles.playBtn, { marginLeft: 8 }]}
                    >
                      <Feather name="trash-2" size={18} color="#D9534F" />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.cardMeta, { color: '#666666' }]}>
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
            );
          }}
        />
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
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E4ECF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    fontSize: 12,
    fontWeight: '500',
    paddingTop: 6,
  },
});
