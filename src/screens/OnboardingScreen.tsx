import React from 'react';
import { View, Image, TouchableOpacity, Text, StyleSheet, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../auth/AuthContext';
import { useNavigation } from '@react-navigation/native';

 export const OnboardingScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();

  const handleGetStarted = () => {
    if (user?.uid) {
      navigation.replace('MainTabs', { screen: 'Home' });
    } else {
      navigation.replace('AuthStack');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#544CD8" />
      <Image
        source={require('../../assets/Untitled design.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <View style={styles.overlay} />
      <View style={styles.contentContainer}>
        <Text style={styles.appName}>Idea Drift</Text>
        <Text style={styles.subtitleCenter}>The Ultimate Platform for Streamlining</Text>
        <Text style={styles.subtitleLeft}>Creativity, Productivity, and Idea Management.</Text>
        <TouchableOpacity style={styles.getStartedButton} onPress={handleGetStarted} activeOpacity={0.9}>
          <LinearGradient
            colors={['#3B82F6', '#EC4899']}
            style={styles.gradientButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.buttonText}>Get Started</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  contentContainer: {
    position: 'absolute',
    top: '17.5%',
    left: 32,
    right: 32,
    alignItems: 'flex-start',
    paddingHorizontal: 0,
  },
  appName: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
    lineHeight: 56,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 2, height: 4 },
    textShadowRadius: 12,
    fontFamily: 'System-Bold',
    textTransform: 'capitalize',
    textAlign: 'left',
    width: '100%',
    marginBottom: 12,
  },
  subtitleCenter: {
    fontSize: 20,
    color: '#F8FAFC',
    lineHeight: 27,
    fontWeight: '500',
    letterSpacing: 0.3,
    textAlign: 'center',
    width: '100%',
    marginBottom: 4,
  },
  subtitleLeft: {
    fontSize: 20,
    color: '#F8FAFC',
    lineHeight: 27,
    fontWeight: '400',
    letterSpacing: 0.2,
    textAlign: 'left',
    width: 320,
    marginBottom: 8,
  },
  getStartedButton: {
    width: 170,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    alignSelf: 'flex-start',
    marginTop: 20,
  },
  gradientButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
