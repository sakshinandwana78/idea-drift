import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Image, FlatList } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAppState } from '../state/AppState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { daysAgoLabel } from '../utils/date';

export const ScreenshotIdeasScreen = () => {
  const { theme } = useTheme();
  const { ideas } = useAppState();
  const insets = useSafeAreaInsets();

  const screenshotIdeas = useMemo(
    () => ideas.filter(i => Boolean(i.imageUri)),
    [ideas]
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Screenshot ideas</Text>
      {screenshotIdeas.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>No screenshots yet.</Text>
        </View>
      ) : (
        <FlatList
          data={screenshotIdeas}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const title = item.text?.trim() || 'Screenshot';
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle, shadowColor: theme.colors.fabShadow },
                ]}
              >
                {item.imageUri ? (
                  <View style={{ position: 'relative' }}>
                    <Image source={{ uri: item.imageUri }} style={styles.image} />
                    <View
                      style={[
                        styles.overlayChip,
                        { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.borderSubtle },
                      ]}
                    >
                      <Text style={{ color: theme.colors.primary, fontWeight: '600', fontSize: 12 }}>
                        Screenshot
                      </Text>
                    </View>
                  </View>
                ) : null}
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[styles.cardMeta, { color: theme.colors.textSecondary }]}>
                  {daysAgoLabel(item.createdAt)}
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
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  image: {
    width: '100%',
    height: 180,
  },
  overlayChip: {
    position: 'absolute',
    left: 10,
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  cardMeta: {
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 4,
  },
});
