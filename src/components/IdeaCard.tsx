import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { TagChip } from './TagChip';

type Props = {
  text: string;
  tags: string[];
  createdAt: Date;
  highlighted?: boolean;
};

const daysAgo = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

export const IdeaCard = ({ text, tags, createdAt, highlighted = false }: Props) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: highlighted ? theme.colors.cardHighlighted : theme.colors.card,
          borderColor: theme.colors.borderSubtle,
          shadowColor: theme.colors.fabShadow,
        },
      ]}
    >
      <Text style={[styles.text, { color: theme.colors.textPrimary }]}>{text}</Text>
      <View style={styles.tagsRow}>
        {tags.slice(0, 6).map(t => (
          <TagChip key={t} label={t} />
        ))}
      </View>
      <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>
        Saved {daysAgo(createdAt)} days ago
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    marginBottom: 12,
  },
  text: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  meta: {
    fontSize: 12,
    fontWeight: '500',
  },
});

