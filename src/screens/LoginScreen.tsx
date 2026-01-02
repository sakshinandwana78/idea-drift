import React, { useEffect, useRef, useState } from 'react';
import { ImageBackground, View, Text, StyleSheet, TextInput, TouchableOpacity, Pressable, KeyboardAvoidingView, Platform, Image, Keyboard } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { sharedLayout } from './sharedLayout';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { SuccessPopup } from '../components/Popup';
import type { MainTabParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = NativeStackScreenProps<RootStackParamList, 'LoginScreen'>;

export const LoginScreen = ({ navigation }: Props) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const BG = require('../../assets/Idea Drift (3).png');
  const ILL = require('../../assets/Sign up-bro.png');
  const { theme } = useTheme();
  const scrollRef = useRef<any>(null);
  const { login, consumeNotice } = useAuth();
  const [noticeVisible, setNoticeVisible] = useState<boolean>(false);
  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSubmit = () => {
    const e = email.trim();
    const p = password.trim();
    if (!e || !p) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    login(e, p)
      .then(async () => {
        // Persist token ONLY after successful login to enable auto-login on app reopen
        await AsyncStorage.setItem('auth_token', '1');
        navigation.navigate('MainTabs');
      })
      .catch((err) => {
        const code = err?.code || '';
        if (code === 'auth/invalid-email') setError('Invalid email format.');
        else if (code === 'auth/user-not-found') setError('No account found with this email.');
        else if (code === 'auth/wrong-password') setError('Incorrect password.');
        else if (code === 'auth/too-many-requests') setError('Too many attempts. Try again later.');
        else setError('Login failed. Please try again.');
      });
  };

  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    });
    const msg = consumeNotice();
    if (msg) {
      setNoticeMessage(msg);
      setNoticeVisible(true);
      noticeTimerRef.current = setTimeout(() => {
        setNoticeVisible(false);
        setNoticeMessage('');
        noticeTimerRef.current = null;
      }, 2000);
    }
    return () => {
      hideSub.remove();
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
    };
  }, []);

  return (
    <>
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={24} style={styles.kav}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.canGoBack() ? navigation.goBack() : undefined}
            style={styles.backBtn}
          >
            <Feather name="arrow-left" size={20} color="#FFFFFF" />
          </Pressable>

          <KeyboardAwareScrollView
            innerRef={(ref) => {
              // @ts-ignore
              scrollRef.current = ref;
            }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid
            extraScrollHeight={20}
            showsVerticalScrollIndicator={false}
          >
          <View style={sharedLayout.authFormContainer}>
            <View style={styles.topArea}>
              <Text style={[styles.heading, { color: theme.colors.textPrimary }]}>Login</Text>
              <Image source={ILL} style={styles.illustration} resizeMode="contain" />
            </View>
            <View style={styles.card}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor="#5C758B"
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                blurOnSubmit={false}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor="#5C758B"
                secureTextEntry
                style={styles.input}
                autoCapitalize="none"
                returnKeyType="next"
                blurOnSubmit={false}
              />
            </View>

            <TouchableOpacity accessibilityRole="button" onPress={handleSubmit} style={styles.primaryButton}>
              <Text style={styles.primaryButtonLabel}>Submit</Text>
            </TouchableOpacity>

            {error ? <Text style={[styles.linkText, { color: '#B00020', textAlign: 'center' }]}>{error}</Text> : null}

            <Pressable accessibilityRole="button" onPress={() => navigation.navigate('ForgotPasswordScreen')} style={styles.linkRow}>
              <Text style={styles.linkText}>Forgot Password?</Text>
            </Pressable>

            <View style={styles.bottomRow}>
              <Text style={styles.bottomText}>Don’t have an account? </Text>
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate('SignupScreen')}>
                <Text style={[styles.bottomText, styles.bottomLink]}>Sign Up</Text>
              </Pressable>
            </View>
          </View>
          </KeyboardAwareScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
    <SuccessPopup visible={noticeVisible} message={noticeMessage} />
    </>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  kav: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  backBtn: {
    position: 'absolute',
    left: 12,
    top: 12,
    padding: 8,
    zIndex: 2,
  },
  topArea: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  illustration: {
    width: '82%',
    height: 240,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0F0',
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#0F1B27',
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  primaryButton: {
    marginTop: 14,
    alignSelf: 'center',
    width: '88%',
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1B2F',
  },
  primaryButtonLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  linkRow: {
    alignItems: 'center',
    marginTop: 10,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1B2F',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  bottomText: {
    fontSize: 14,
    color: '#0F1B27',
  },
  bottomLink: {
    fontWeight: '700',
    color: '#1A1B2F',
  },
});
