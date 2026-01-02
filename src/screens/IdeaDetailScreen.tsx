import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { IdeasStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { getIdea, type Idea } from '../services/ideasService';
import { Audio } from 'expo-av';

type Props = NativeStackScreenProps<IdeasStackParamList, 'IdeaDetail'>;

export const IdeaDetailScreen = ({ route }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [idea, setIdea] = useState<Idea | null>(null);
  const [error, setError] = useState<string>('');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState<boolean>(false);

  useEffect(() => {
    const id = route.params?.id;
    if (!id || !user?.uid) return;
    getIdea(user.uid, id)
      .then(setIdea)
      .catch(() => setError('Failed to load idea.'));
    return () => {
      if (sound) {
        sound.unloadAsync().catch(() => {});
        setSound(null);
      }
    };
  }, [route.params?.id, user?.uid]);

  const togglePlay = async () => {
    if (!idea?.audioUrl) return;
    try {
      if (!sound) {
        const { sound: snd } = await Audio.Sound.createAsync({ uri: idea.audioUrl });
        setSound(snd);
        setPlaying(true);
        await snd.playAsync();
      } else {
        if (playing) {
          await sound.pauseAsync();
          setPlaying(false);
        } else {
          await sound.playAsync();
          setPlaying(true);
        }
      }
    } catch {}
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Idea Details</Text>
      {!idea ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>{error || 'Loading...'}</Text>
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
          {idea.imageUrl ? <Image source={{ uri: idea.imageUrl }} style={styles.image} /> : null}
          {idea.text ? (
            <Text style={[styles.bodyText, { color: theme.colors.textPrimary }]}>{idea.text}</Text>
          ) : null}
          {idea.audioUrl ? (
            <Pressable accessibilityRole="button" style={styles.audioRow} onPress={togglePlay}>
              <Feather name={playing ? 'pause-circle' : 'play-circle'} size={20} color={theme.colors.textPrimary} />
              <Text style={[styles.audioLabel, { color: theme.colors.textPrimary }]}>
                {playing ? 'Pause audio' : 'Play audio'}
              </Text>
            </Pressable>
          ) : null}
          <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>
            {new Date(idea.createdAt).toLocaleString()}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 22, fontWeight: '700', paddingTop: 8, marginBottom: 8 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  image: { width: '100%', height: 220, borderRadius: 12, marginBottom: 10 },
  bodyText: { fontSize: 16 },
  audioRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  audioLabel: { marginLeft: 8, fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 12, fontWeight: '500', marginTop: 10 },
});
