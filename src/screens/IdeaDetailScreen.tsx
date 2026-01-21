import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable, TouchableOpacity, Modal, TextInput, Share, Alert, ScrollView } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { IdeasStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { type Idea, updateIdea, deleteIdea, setFavorite, setProgress, setCompleted, duplicateIdea } from '../services/ideasService';
import { Audio } from 'expo-av';
import { db } from '../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';

type Props = NativeStackScreenProps<IdeasStackParamList, 'IdeaDetail'>;

export const IdeaDetailScreen = ({ route, navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [idea, setIdea] = useState<Idea | null>(null);
  const [error, setError] = useState<string>('');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState<boolean>(false);
  const [editing, setEditing] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('General');
  const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
  const [progress, setProgressState] = useState<number>(0);
  const CATEGORIES = ['General', 'Design', 'Product', 'Marketing', 'Tech', 'Growth', 'UX', 'Content', 'Finance', 'Operations'];
  const lastDeletedRef = useRef<Idea | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(0);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);

  useEffect(() => {
    const id = route.params?.id;
    if (!id || !user?.uid) return;
    const ref = doc(db, 'users', user.uid, 'ideas', id);
    const unsub = onSnapshot(
      ref,
      (d) => {
        if (!d.exists()) {
          setIdea(null);
          setError('Idea not found.');
          return;
        }
        const data = d.data() as any;
        const parsed: Idea = {
          id: d.id,
          text: typeof data.text === 'string' ? data.text : undefined,
          title: typeof data.title === 'string' ? data.title : undefined,
          description: typeof data.description === 'string' ? data.description : undefined,
          category: typeof data.category === 'string' ? data.category : undefined,
          priority: data.priority === 'low' || data.priority === 'med' || data.priority === 'high' ? data.priority : undefined,
          progress: typeof data.progress === 'number' ? data.progress : 0,
          favorite: Boolean(data.favorite),
          completed: Boolean(data.completed),
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
          audioUrl: typeof data.audioUrl === 'string' ? data.audioUrl : undefined,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.map(String) : undefined,
          createdAt: Number(data.createdAt ?? Date.now()),
          userId: user.uid,
        };
        setIdea(parsed);
        setTitle(String(parsed.title ?? ''));
        setDescription(String(parsed.description ?? ''));
        setCategory(String(parsed.category ?? 'General'));
        setPriority(parsed.priority ?? 'med');
        setProgressState(typeof parsed.progress === 'number' ? parsed.progress : 0);
        setError('');
      },
      () => setError('Failed to load idea.')
    );
    return () => {
      unsub && unsub();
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

  const handleFavorite = async () => {
    if (!idea || !user?.uid) return;
    await setFavorite(user.uid, idea.id, !idea.favorite);
  };

  const handleShare = async () => {
    if (!idea) return;
    const titleText = idea.title?.trim() || 'Idea';
    const desc = idea.description?.trim() || idea.text?.trim() || '';
    const content = `${titleText}${desc ? ` — ${desc}` : ''}`;
    try {
      await Share.share({ message: content });
    } catch {}
  };

  const handleDelete = async () => {
    if (!idea || !user?.uid) return;
    Alert.alert('Delete Idea', 'Are you sure you want to delete this idea?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          lastDeletedRef.current = idea;
          await deleteIdea(user.uid, idea.id);
          Alert.alert('Deleted • Undo', '', [
            {
              text: 'Undo',
              onPress: async () => {
                const src = lastDeletedRef.current;
                if (!src) return;
                const newId = await duplicateIdea(user.uid, src.id);
                if (newId) navigation.replace('IdeaDetail' as any, { id: newId });
                lastDeletedRef.current = null;
              },
            },
            { text: 'OK' },
          ]);
        },
      },
    ]);
  };

  const handleDuplicate = async () => {
    if (!idea || !user?.uid) return;
    const newId = await duplicateIdea(user.uid, idea.id);
    if (newId) navigation.replace('IdeaDetail' as any, { id: newId });
  };

  const handleComplete = async () => {
    if (!idea || !user?.uid) return;
    await setCompleted(user.uid, idea.id, true);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 1500);
  };

  const handleProgressChange = async (delta: number) => {
    if (!idea || !user?.uid) return;
    const next = Math.max(0, Math.min(100, progress + delta));
    setProgressState(next);
    await setProgress(user.uid, idea.id, next);
  };

  const handleEditSave = async () => {
    if (!idea || !user?.uid) return;
    await updateIdea(user.uid, idea.id, {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
    });
    setEditing(false);
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerStyle: { backgroundColor: '#3d60d5', height: 56 },
      headerTintColor: '#FFFFFF',
      headerTitle: () => (
        <Text style={{ fontSize: 17, fontWeight: '600', color: '#FFFFFF', marginLeft: 12 }}>
          Idea details
        </Text>
      ),
      headerTitleAlign: 'left',
      headerLeft: () => (
        <TouchableOpacity
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={{ paddingHorizontal: 4 }}
        >
          <Feather name="chevron-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      ),
      headerRight: () => <View style={{ width: 48 }} />,
    });
  }, [navigation]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {!idea ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>{error || 'Loading...'}</Text>
        </View>
      ) : (
          <View style={[styles.cardPremium, { shadowColor: theme.colors.fabShadow }]}>
          <View style={styles.iconRowTopRight}>
            <TouchableOpacity accessibilityRole="button" onPress={handleFavorite} activeOpacity={0.85} style={styles.iconPill}>
              <Feather name="star" size={18} color={idea?.favorite ? '#FFD700' : '#3d60d5'} />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => setEditing(true)} activeOpacity={0.85} style={styles.iconPill}>
              <Feather name="edit-2" size={18} color="#3d60d5" />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={handleDelete} activeOpacity={0.85} style={styles.iconPill}>
              <Feather name="trash-2" size={18} color="#EF4444" />
            </TouchableOpacity>
          </View>
          <View style={styles.headerRow}>
            <View style={[styles.badge, { backgroundColor: '#E0EDFF', borderColor: '#3B82F6' }]}>
              <Text style={[styles.badgeText, { color: '#1E3A8A' }]}>{idea.category || 'General'}</Text>
            </View>
          </View>
          <Text style={[styles.detailTitle, { color: '#1F2937' }]} numberOfLines={2}>
            {idea.title?.trim() || 'Untitled'}
          </Text>
          {idea.description ? (
            <Text style={[styles.bodyText, { color: theme.colors.textPrimary }]}>{idea.description}</Text>
          ) : idea.text ? (
            <Text style={[styles.bodyText, { color: theme.colors.textPrimary }]}>{idea.text}</Text>
          ) : null}
          {Array.isArray(idea.imageUrls) && idea.imageUrls.length > 0 ? (
            <View style={{ marginTop: 12 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {idea.imageUrls.map((u, idx) => (
                  <View key={`${u}-${idx}`} style={{ marginRight: 8 }}>
                    <Image source={{ uri: u }} style={styles.thumb} />
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : idea.imageUrl ? <Image source={{ uri: idea.imageUrl }} style={styles.image} /> : null}
          
          {idea.audioUrl ? (
            <Pressable accessibilityRole="button" style={styles.audioRow} onPress={togglePlay}>
              <Feather name={playing ? 'pause-circle' : 'play-circle'} size={20} color={theme.colors.textPrimary} />
              <Text style={[styles.audioLabel, { color: theme.colors.textPrimary }]}>{playing ? 'Pause audio' : 'Play audio'}</Text>
            </Pressable>
          ) : null}
          <View style={styles.progressRow}>
            <Text style={[styles.progressLabel, { color: theme.colors.textSecondary }]}>Progress</Text>
            <View style={styles.progressControls}>
              <TouchableOpacity accessibilityRole="button" onPress={() => handleProgressChange(-10)} style={[styles.progressBtn, { borderColor: '#E0E0F0' }]}>
                <Text style={styles.progressBtnLabel}>-10%</Text>
              </TouchableOpacity>
              <Text style={[styles.progressValue, { color: theme.colors.textPrimary }]}>{progress}%</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => handleProgressChange(10)} style={[styles.progressBtn, { borderColor: '#E0E0F0' }]}>
                <Text style={styles.progressBtnLabel}>+10%</Text>
              </TouchableOpacity>
            </View>
            <Pressable
              style={styles.progressTrack}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              onPress={(e) => {
                if (!trackWidth || !idea || !user?.uid) return;
                const x = e.nativeEvent.locationX;
                const ratio = Math.max(0, Math.min(1, x / trackWidth));
                const next = Math.round(ratio * 100);
                setProgressState(next);
                setProgress(user.uid, idea.id, next);
              }}
            >
              <View style={[styles.progressFillBar, { width: `${Math.max(0, Math.min(100, progress))}%` }]} />
            </Pressable>
          </View>
          <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>{new Date(idea.createdAt).toLocaleString()}</Text>
        </View>
      )}
      <Modal visible={editing} transparent animationType="fade" onRequestClose={() => setEditing(false)}>
        <View style={styles.modalWrap}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
            <Text style={[styles.fieldLabel, { color: theme.colors.textPrimary }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter a title"
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.input, { color: theme.colors.textPrimary }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.colors.textPrimary, marginTop: 12 }]}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Write details..."
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.textArea, { color: theme.colors.textPrimary }]}
              multiline
            />
            <Text style={[styles.fieldLabel, { color: theme.colors.textPrimary, marginTop: 12 }]}>Category</Text>
            <View style={styles.wrapRow}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  accessibilityRole="button"
                  onPress={() => setCategory(c)}
                  style={[
                    styles.pill,
                    { borderColor: c === category ? '#3B82F6' : theme.colors.borderSubtle, backgroundColor: c === category ? '#E0EDFF' : theme.colors.card },
                  ]}
                >
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: c === category ? '800' : '600', fontSize: 12 }}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16 }}>
              <TouchableOpacity accessibilityRole="button" onPress={() => setEditing(false)} style={[styles.topBtn, { marginRight: 8 }]}>
                <Text style={[styles.topBtnLabel, { color: theme.colors.textPrimary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" onPress={handleEditSave} style={styles.topBtn}>
                <Text style={[styles.topBtnLabel, { color: theme.colors.textPrimary }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {showConfetti ? (
        <View pointerEvents="none" style={styles.confettiWrap}>
          <Text style={styles.confettiEmoji}>🎉</Text>
          <Text style={[styles.confettiEmoji, { left: '20%' }]}>🎉</Text>
          <Text style={[styles.confettiEmoji, { left: '60%' }]}>🎉</Text>
          <Text style={[styles.confettiEmoji, { left: '80%' }]}>🎉</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, marginBottom: 12 },
  topBtn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0F0' },
  topBtnLabel: { fontSize: 13, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  cardPremium: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 20,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginTop: 12,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, marginRight: 8 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  detailTitle: { fontSize: 20, fontWeight: '700', lineHeight: 28, marginBottom: 8 },
  image: { width: '100%', height: 220, borderRadius: 12, marginBottom: 10 },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  bodyText: { fontSize: 16 },
  audioRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  audioLabel: { marginLeft: 8, fontSize: 14, fontWeight: '600' },
  progressRow: { marginTop: 8 },
  progressLabel: { fontSize: 12, fontWeight: '700' },
  progressControls: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  progressBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, backgroundColor: '#FFFFFF' },
  progressBtnLabel: { fontSize: 12, fontWeight: '800' },
  progressValue: { marginHorizontal: 12, fontSize: 14, fontWeight: '800' },
  progressTrack: {
    height: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E0E0F0',
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFillBar: {
    height: '100%',
    backgroundColor: '#10B981',
  },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  actionPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  actionLabel: { fontSize: 12, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '500', marginTop: 10 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  modalCard: { width: '100%', borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12 },
  fieldLabel: { fontSize: 14, fontWeight: '800' },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0F0',
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0F0',
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  iconRowTopRight: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    gap: 12,
    zIndex: 2,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  confettiWrap: { position: 'absolute', top: '20%', left: 0, right: 0, alignItems: 'center' },
  confettiEmoji: { fontSize: 42, position: 'absolute' },
});
