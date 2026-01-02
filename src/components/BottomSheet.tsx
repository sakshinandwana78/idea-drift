import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Feather } from '@expo/vector-icons';

export type Action = { label: string; icon: string; onPress: () => void };
export type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  actions: Action[];
};

const { height } = Dimensions.get('window');

export const BottomSheet = ({ visible, onClose, actions }: BottomSheetProps) => {
  const { theme } = useTheme();
  const translateY = useRef(new Animated.Value(height)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const toValue = visible ? 0 : height;
    Animated.parallel([
      Animated.timing(translateY, { toValue, duration: 260, useNativeDriver: true }),
      Animated.timing(backdropOpacity, {
        toValue: visible ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, translateY, backdropOpacity]);

  return (
    <>
      <Animated.View
        style={[styles.backdrop, { backgroundColor: theme.colors.backdrop, opacity: backdropOpacity }]}
        pointerEvents={visible ? 'auto' : 'none'}
      />
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.borderSubtle,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.handle} />
        {actions.map(a => (
          <Pressable
            key={a.label}
            onPress={() => {
              a.onPress();
              onClose();
            }}
            accessibilityRole="button"
            style={styles.actionRow}
          >
            <Feather name={a.icon as any} size={20} color={theme.colors.textPrimary} />
            <Text style={[styles.actionText, { color: theme.colors.textPrimary }]}>{a.label}</Text>
          </Pressable>
        ))}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          style={[styles.actionRow, styles.closeRow]}
        >
          <Feather name="x" size={20} color={theme.colors.textSecondary} />
          <Text style={[styles.actionText, { color: theme.colors.textSecondary }]}>Close</Text>
        </Pressable>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 6,
    paddingBottom: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B7AEE3',
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
  },
  closeRow: {
    marginTop: 8,
  },
});

