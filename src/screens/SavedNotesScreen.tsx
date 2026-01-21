import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { listenNotes, deleteNoteIdea } from '../services/ideasService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { IdeasStackParamList } from '../navigation/types';
import { Feather } from '@expo/vector-icons';

type Props = NativeStackScreenProps<IdeasStackParamList, 'SavedNotes'>;

export const SavedNotesScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [notes, setNotes] = useState<Array<{ id: string; text: string; imageUris?: string[]; createdAt: number }>>([]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = listenNotes(user.uid, setNotes);
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  const noteIdeas = useMemo(() => notes, [notes]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Saved notes</Text>
      {!user?.uid ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>Login to view notes.</Text>
        </View>
      ) : noteIdeas.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>No notes yet.</Text>
        </View>
      ) : (
        <FlatList
          data={noteIdeas}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const title = item.text?.trim() || 'Untitled';
            const thumbnails = item.imageUris || [];
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: '#ffffff', borderColor: theme.colors.borderSubtle, shadowColor: theme.colors.fabShadow },
                ]}
              >
                <Text style={[styles.cardTitle, { color: '#000000' }]} numberOfLines={3}>
                  {title}
                </Text>
                {thumbnails && thumbnails.length > 0 ? (
                  <View style={styles.thumbRow}>
                    {thumbnails.slice(0, 4).map((uri, idx) => (
                      <Image key={`${uri}-${idx}`} source={{ uri }} style={styles.thumb} />
                    ))}
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[styles.cardMeta, { color: '#666666' }]}>{new Date(item.createdAt).toLocaleString()}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => deleteNoteIdea(item.id)}
                    style={styles.deleteButton}
                  >
                    <Feather name="trash-2" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  thumbRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  thumb: { width: 40, height: 40, borderRadius: 8, marginRight: 8 },
  cardMeta: {
    fontSize: 12,
    fontWeight: '500',
    paddingTop: 6,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
