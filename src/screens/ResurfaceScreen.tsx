import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAppState } from '../state/AppState';
import { IdeaCard } from '../components/IdeaCard';

export const ResurfaceScreen = () => {
  const { theme } = useTheme();
  const { getResurfacedWeekly } = useAppState();
  const ideas = getResurfacedWeekly();

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Weekly Review</Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Ideas saved earlier that may be ready to use.
      </Text>

      {ideas.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={{ color: theme.colors.textSecondary }}>
            No ideas to resurface this week yet.
          </Text>
        </View>
      ) : (
        ideas.map(i => (
          <View key={i.id} style={{ marginBottom: 12 }}>
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.borderSubtle,
                borderWidth: 1,
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 6,
                marginBottom: 6,
              }}
            >
              <Text style={{ color: theme.colors.primary, fontWeight: '600', fontSize: 12 }}>
                Resurfaced
              </Text>
            </View>
            <IdeaCard text={i.text} tags={i.tags} createdAt={i.createdAt} highlighted />
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 6,
    marginBottom: 16,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
});
