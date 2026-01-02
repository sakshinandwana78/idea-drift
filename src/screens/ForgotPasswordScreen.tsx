import React, { useEffect, useRef, useState } from 'react';
import { ImageBackground, View, Text, StyleSheet, TextInput, TouchableOpacity, Pressable, KeyboardAvoidingView, Platform, Image, Keyboard, Alert } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sharedLayout } from './sharedLayout';
import { useAuth } from '../auth/AuthContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPasswordScreen'>;

export const ForgotPasswordScreen = ({ navigation }: Props) => {
  const [email, setEmail] = useState<string>('');
  const BG = require('../../assets/Idea Drift (3).png');
  const ILL = require('../../assets/Reset password-cuate.png');
  const scrollRef = useRef<any>(null);
  const { sendResetLink } = useAuth();
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleSubmit = () => {
    const e = email.trim();
    if (!e) {
      setError('Please enter your email.');
      setMessage('');
      return;
    }
    setError('');
    setMessage('');
    sendResetLink(e)
      .then(() => {
        setMessage('Password reset link sent if this email exists.');
      })
      .catch((err) => {
        const code = err?.code || '';
        if (code === 'auth/invalid-email') setError('Invalid email format.');
        else setError('Failed to send reset link. Please try again.');
      });
  };

  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    });
    return () => {
      hideSub.remove();
    };
  }, []);

  return (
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
            <View style={[sharedLayout.authFormContainer, styles.authFormLift]}>
              <View style={styles.topArea}>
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
              </View>
              <TouchableOpacity accessibilityRole="button" onPress={handleSubmit} style={styles.primaryButton}>
                <Text style={styles.primaryButtonLabel}>Send Link</Text>
              </TouchableOpacity>
              {message ? <Text style={[styles.bottomText, { textAlign: 'center', color: '#1A7F37' }]}>{message}</Text> : null}
              {error ? <Text style={[styles.bottomText, { textAlign: 'center', color: '#B00020' }]}>{error}</Text> : null}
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
  authFormLift: {
    justifyContent: 'center',
    paddingBottom: 64,
    marginBottom: 64,
  },
});
