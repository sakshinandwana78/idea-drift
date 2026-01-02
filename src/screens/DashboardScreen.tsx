import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ImageBackground, Pressable, Animated, Modal, Text, Image, StatusBar, ScrollView, Platform } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SuccessPopup } from '../components/Popup';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const DashboardScreen = ({ navigation, route }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const homeBg = require('../../assets/home-bg (14).png');
  const scale = useRef(new Animated.Value(1)).current;
  const [showCaptureModal, setShowCaptureModal] = useState(false);
  const WRITE_ICON = require('../../assets/icon/note.png');
  const SCREENSHOT_ICON = require('../../assets/icon/picture.png');
  const VOICE_ICON = require('../../assets/icon/podcast.png');
  const translateY = useRef(new Animated.Value(300)).current;
  const [loginSuccessVisible, setLoginSuccessVisible] = useState<boolean>(false);
  const loginTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const MethodCard = ({
    icon,
    title,
    subtitle,
    onPress,
  }: {
    icon: ImageSourcePropType;
    title: string;
    subtitle: string;
    onPress: () => void;
  }) => {
    const cardScale = useRef(new Animated.Value(1)).current;
    const handleCardPress = () => {
      Animated.sequence([
        Animated.timing(cardScale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
        Animated.timing(cardScale, { toValue: 1, duration: 80, useNativeDriver: true }),
      ]).start(() => {
        onPress();
      });
    };
    return (
      <Animated.View style={[styles.methodCard, { transform: [{ scale: cardScale }] }]}>
        <Pressable accessibilityRole="button" onPress={handleCardPress} style={styles.cardPressArea}>
          <View style={styles.leftRow}>
            <View style={styles.iconContainer}>
              <Image source={icon} style={styles.cardIcon} />
            </View>
            <View style={styles.textWrap}>
              <Text style={styles.titleText}>{title}</Text>
              <Text style={styles.subtitleText} numberOfLines={1} ellipsizeMode="tail">
                {subtitle}
              </Text>
            </View>
          </View>
          <View style={styles.cardRight}>
            <Feather name="chevron-right" size={18} color="#9696E2" />
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.9, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() => {
      setShowCaptureModal(true);
    });
  };

  const handleClose = () => {
    Animated.timing(translateY, { toValue: 300, duration: 200, useNativeDriver: true }).start(() => {
      setShowCaptureModal(false);
    });
  };

  useEffect(() => {
    if (showCaptureModal) {
      Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    }
  }, [showCaptureModal, translateY]);

  useEffect(() => {
    const show = (route?.params as any)?.showLoginPopup;
    if (show) {
      setLoginSuccessVisible(true);
      loginTimerRef.current = setTimeout(() => {
        setLoginSuccessVisible(false);
        navigation.setParams({ showLoginPopup: undefined } as any);
        loginTimerRef.current = null;
      }, 2000);
    }
    return () => {
      if (loginTimerRef.current) {
        clearTimeout(loginTimerRef.current);
        loginTimerRef.current = null;
      }
    };
  }, [route?.params, navigation]);

  return (
    <ImageBackground source={homeBg} resizeMode="cover" style={styles.bg}>
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" translucent={false} />
        <View style={styles.contentContainer}>
          <View style={styles.fabContainer}>
            <Animated.View style={{ transform: [{ scale }] }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Capture idea"
                onPress={handlePress}
                style={[
                  styles.plusBtn,
                  {
                    backgroundColor: '#544CD8',
                    shadowColor: theme.colors.fabShadow,
                  },
                ]}
              >
                <Feather name="plus" size={30} color="#FFFFFF" />
              </Pressable>
            </Animated.View>
          </View>

          <Modal
            visible={showCaptureModal}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
          >
            <Pressable style={styles.modalContainer} onPress={handleClose} accessibilityRole="button">
              <Animated.View
                style={[
                  styles.modalContent,
                  {
                    transform: [{ translateY }],
                    paddingBottom: Platform.OS === 'android' ? insets.bottom + 24 : 16,
                    maxHeight: Platform.OS === 'android' ? '60%' : '65%',
                  },
                ]}
                onStartShouldSetResponder={() => true}
              >
                <View style={styles.modalHeader}>
                  <Text style={styles.modalHeaderTitle}>CAPTURE IDEA</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleClose}
                    hitSlop={8}
                  >
                    <Feather name="x" size={18} color="#FFFFFF" />
                  </Pressable>
                </View>
                <ScrollView contentContainerStyle={styles.cardsWrapper}>
                  {/* Screenshots are attached from NoteIdea only; modal shows two options */}
                  <MethodCard
                    icon={WRITE_ICON}
                    title="Note idea"
                    subtitle="Type your thought as text."
                    onPress={() => {
                      setShowCaptureModal(false);
                      navigation.navigate('Ideas', { screen: 'NoteIdea' } as any);
                    }}
                  />
                  <MethodCard
                    icon={VOICE_ICON}
                    title="Recording"
                    subtitle="Speak your idea out loud."
                    onPress={() => {
                      setShowCaptureModal(false);
                      navigation.navigate('Ideas', { screen: 'RecordIdea' } as any);
                    }}
                  />
                </ScrollView>
              </Animated.View>
            </Pressable>
          </Modal>
        </View>
        <SuccessPopup visible={loginSuccessVisible} message="Logged in successfully." />
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  contentContainer: { flex: 1 },
  fabContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 56,
  },
  plusBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 2, height: 4 },
    elevation: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    maxHeight: '65%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#F3F5FF',
    paddingTop: 0,
    paddingBottom: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    width: '100%',
    height: 60,
    backgroundColor: '#544CD8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#FFFFFF',
  },
  modalClose: {
    alignSelf: 'flex-end',
    padding: 6,
  },
  cardsWrapper: {
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  methodCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 16,
    marginVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardPressArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#D8D8EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
  },
  cardIcon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  titleText: { fontSize: 15, fontWeight: '600', color: '#1A1B2F' },
  subtitleText: { fontSize: 13, color: '#7A8193', marginTop: 2 },
});
