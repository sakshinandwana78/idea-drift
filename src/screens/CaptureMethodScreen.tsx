import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, Image, Platform, StatusBar, ImageSourcePropType } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';

type Props = NativeStackScreenProps<RootStackParamList, 'CaptureMethod'>;

type CaptureMethodCardProps = {
  iconSource: ImageSourcePropType;
  title: string;
  subtitle: string;
  onPress: () => void;
  backgroundColor?: string;
  borderColor?: string;
};

const CaptureMethodCard = ({
  iconSource,
  title,
  subtitle,
  onPress,
  backgroundColor = '#FFFFFF',
  borderColor = '#E0E0F0',
}: CaptureMethodCardProps) => {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() => {
      onPress();
    });
  };
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        onPress={handlePress}
        style={[styles.card, { backgroundColor, borderColor }]}
      >
        <View style={styles.cardLeft}>
          <Image source={iconSource} style={styles.cardIcon} />
        </View>
        <View style={styles.cardCenter}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
        <View style={styles.cardRight}>
          <Feather name="chevron-right" size={20} color="#9696E2" />
        </View>
      </Pressable>
    </Animated.View>
  );
};

export const CaptureMethodScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const WRITE_ICON = require('../../assets/icon/note.png');
  const SCREENSHOT_ICON = require('../../assets/icon/picture.png');
  const VOICE_ICON = require('../../assets/icon/podcast.png');
  return (
    <SafeAreaView
      style={[
        styles.safe,
        {
          paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardsWrapper}>
          <CaptureMethodCard
            iconSource={WRITE_ICON}
            title="Write idea"
            subtitle="Type your thought as text."
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'Ideas',
                params: { screen: 'NoteIdea' },
              })
            }
            backgroundColor="#FFFFFF"
            borderColor="#E0E0F0"
          />
          <CaptureMethodCard
            iconSource={SCREENSHOT_ICON}
            title="Attach screenshot"
            subtitle="Capture visual inspiration."
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'Ideas',
                params: { screen: 'NoteIdea' },
              })
            }
            backgroundColor="#FFFFFF"
            borderColor="#E0E0F0"
          />
          <CaptureMethodCard
            iconSource={VOICE_ICON}
            title="Voice note"
            subtitle="Speak your idea out loud."
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'Ideas',
                params: { screen: 'RecordIdea' },
              })
            }
            backgroundColor="#FFFFFF"
            borderColor="#E0E0F0"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F3F5FF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  cardsWrapper: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 24,
    paddingHorizontal: 0,
  },
  card: {
    width: '88%',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 20,
    marginVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardLeft: {
    width: 40,
    alignItems: 'flex-start',
    marginRight: 12,
  },
  cardCenter: {
    flex: 1,
  },
  cardRight: {
    width: 24,
    alignItems: 'flex-end',
  },
  cardIcon: {
    width: 32,
    height: 32,
    resizeMode: 'contain',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F1B27',
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#5C758B',
    marginTop: 2,
  },
});
