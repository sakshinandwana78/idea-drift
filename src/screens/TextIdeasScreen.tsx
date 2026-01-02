import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAppState } from '../state/AppState';
import { IdeaCard } from '../components/IdeaCard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TextIdeasScreen = () => {
  const { theme } = useTheme();
  const { ideas } = useAppState();
  const insets = useSafeAreaInsets();

  const textIdeas = useMemo(
    () => ideas.filter(i => !i.audioUri && !i.imageUri),
    [ideas]
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Written ideas</Text>
      {textIdeas.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>No written ideas yet.</Text>
        </View>
      ) : (
        <FlatList
          data={textIdeas}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <IdeaCard text={item.text} tags={item.tags} createdAt={item.createdAt} />
          )}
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
});

