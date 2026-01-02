import React, { useEffect, useRef, useState } from 'react';
import { ImageBackground, View, Text, StyleSheet, TextInput, TouchableOpacity, Pressable, KeyboardAvoidingView, Platform, Image, Keyboard } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sharedLayout } from './sharedLayout';
import { useAuth } from '../auth/AuthContext';
import { SuccessPopup } from '../components/Popup';

type Props = NativeStackScreenProps<RootStackParamList, 'SignupScreen'>;

export const SignupScreen = ({ navigation }: Props) => {
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [mobileNumber, setMobileNumber] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const BG = require('../../assets/Idea Drift (3).png');
  const ILL = require('../../assets/Sign up-cuate.png');
  const scrollRef = useRef<any>(null);
  const { signup, logout } = useAuth();
  const [error, setError] = useState<string>('');
  const [successVisible, setSuccessVisible] = useState<boolean>(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSubmit = () => {
    const e = email.trim();
    const p = password.trim();
    if (!e || !p) {
      setError('Please enter email and password.');
      return;
    }
    setError('');
    signup(e, p, { username: username.trim() || undefined, mobileNumber: mobileNumber.trim() || undefined })
      .then(() => {
        setSuccessVisible(true);
        successTimerRef.current = setTimeout(() => {
          setSuccessVisible(false);
          // Do NOT persist token here; user should log in with credentials next.
          logout().finally(() => {
            navigation.navigate('LoginScreen');
          });
          successTimerRef.current = null;
        }, 2000);
      })
      .catch((err) => {
        const code = err?.code || '';
        if (code === 'auth/invalid-email') setError('Invalid email format.');
        else if (code === 'auth/email-already-in-use') setError('Email already in use.');
        else if (code === 'auth/weak-password') setError('Password is too weak.');
        else setError('Sign up failed. Please try again.');
      });
  };

  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    });
    return () => {
      hideSub.remove();
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
    };
  }, []);

  return (
    <>
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={24} style={styles.kav}>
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
              <Text style={styles.heading}>Sign Up</Text>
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
                value={username}
                onChangeText={setUsername}
                placeholder="Username"
                placeholderTextColor="#5C758B"
                style={styles.input}
                autoCapitalize="none"
                returnKeyType="next"
                blurOnSubmit={false}
              />
              <TextInput
                value={mobileNumber}
                onChangeText={setMobileNumber}
                placeholder="Mobile Number"
                keyboardType="phone-pad"
                placeholderTextColor="#5C758B"
                style={styles.input}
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
              <Text style={styles.primaryButtonLabel}>Sign Up</Text>
            </TouchableOpacity>
            {error ? <Text style={[styles.bottomText, { color: '#B00020', textAlign: 'center' }]}>{error}</Text> : null}

            <View style={styles.bottomRow}>
              <Text style={styles.bottomText}>Have an account? </Text>
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate('LoginScreen')}>
                <Text style={[styles.bottomText, styles.bottomLink]}>Log In</Text>
              </Pressable>
            </View>
          </View>
          </KeyboardAwareScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
    <SuccessPopup visible={successVisible} message="Account created successfully." />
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
