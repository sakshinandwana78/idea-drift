import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Pressable, TextInput, TouchableOpacity } from 'react-native';
import { Audio } from 'expo-av';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { createVoiceIdea } from '../services/ideasService';
import { IdeasStackParamList } from '../navigation/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { sharedLayout } from './sharedLayout';
import { SuccessPopup } from '../components/Popup';

type Props = NativeStackScreenProps<IdeasStackParamList, 'RecordIdea'>;

export const RecordVoiceScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;
  const [note, setNote] = useState<string>('');
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const [successVisible, setSuccessVisible] = useState<boolean>(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const requestMicPermission = useCallback(async (): Promise<boolean> => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      const granted = status === 'granted';
      setHasPermission(granted);
      return granted;
    } catch {
      setHasPermission(false);
      return false;
    }
  }, []);

  useEffect(() => {
    requestMicPermission();
  }, [requestMicPermission]);

  useEffect(() => {
    if (Boolean(recording)) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.08, duration: 600, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1.0, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulse.stopAnimation();
      pulse.setValue(1);
    }
  }, [recording, pulse]);

  const startRecording = useCallback(async () => {
    const permitted = hasPermission === true ? true : await requestMicPermission();
    if (!permitted) return;
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      setRecording(rec);
      setAudioUri(null);
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      setIsPlaying(false);
    } catch {
      setRecording(null);
    }
  }, [hasPermission, requestMicPermission]);

  const stopRecording = useCallback(async () => {
    const rec = recording;
    if (!rec) return;
    try {
      await rec.stopAndUnloadAsync();
      const status = await rec.getStatusAsync();
      if ('durationMillis' in status && typeof status.durationMillis === 'number') {
        setDurationMs(status.durationMillis);
      } else {
        setDurationMs(undefined);
      }
      const uri = rec.getURI();
      setRecording(null);
      setAudioUri(uri ?? null);
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch {
      setRecording(null);
    }
  }, [recording]);

  const playAudio = useCallback(async () => {
    if (!audioUri) return;
    try {
      if (!soundRef.current) {
        const { sound } = await Audio.Sound.createAsync({ uri: audioUri }, { shouldPlay: true });
        soundRef.current = sound;
        sound.setOnPlaybackStatusUpdate(status => {
          if ('isLoaded' in status && status.isLoaded) {
            const playing = Boolean(status.isPlaying);
            setIsPlaying(playing);
            if (status.didJustFinish) {
              setIsPlaying(false);
            }
          }
        });
      } else {
        await soundRef.current.playAsync();
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
    }
  }, [audioUri]);

  const pauseAudio = useCallback(async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      }
    } catch {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      const cleanup = async () => {
        if (recording) {
          try {
            await recording.stopAndUnloadAsync();
          } catch {}
        }
        if (soundRef.current) {
          try {
            await soundRef.current.unloadAsync();
          } catch {}
          soundRef.current = null;
        }
        setIsPlaying(false);
      };
      cleanup();
    };
  }, [recording]);

  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
      setIsPlaying(false);
    }
  }, [audioUri]);

  const handleRecordPress = useCallback(() => {
    if (recording) {
      stopRecording();
      return;
    }
    if (audioUri) {
      startRecording();
      return;
    }
    startRecording();
  }, [recording, audioUri, startRecording, stopRecording]);

  const recordLabel = useMemo(() => {
    if (recording) return 'Stop';
    if (audioUri) return 'Re-record';
    return 'Record';
  }, [recording, audioUri]);

  const statusText = useMemo(() => {
    if (hasPermission === false) return 'Microphone permission denied';
    if (recording) return 'Recording…';
    if (audioUri) return 'Audio captured';
    return 'Tap to record';
  }, [hasPermission, recording, audioUri]);

  const handlePlayPause = useCallback(async () => {
    try {
      if (isPlaying) {
        await pauseAudio();
        setIsPlaying(false);
      } else {
        await playAudio();
        setIsPlaying(true);
      }
    } catch {}
  }, [isPlaying, pauseAudio, playAudio]);

  return (
    <View style={sharedLayout.screen}>
      <View style={sharedLayout.content}>
        <Text style={styles.title}>Voice Note</Text>
        <Text style={styles.status}>{statusText}</Text>

        <View style={styles.mainBlock}>
        {/* Screenshot attach UI intentionally removed from Recording screen.
           Users can attach screenshots only from the Note idea screen. */}
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={recordLabel}
            onPress={handleRecordPress}
            disabled={hasPermission === false}
            style={styles.recordBtn}
          >
            <View
              style={[
                styles.recordInner,
                { backgroundColor: recording ? theme.colors.primary : theme.colors.primarySoft },
              ]}
            >
              <Text style={[styles.recordText, { color: '#FFFFFF' }]}>{recordLabel}</Text>
            </View>
          </Pressable>
        </Animated.View>

        <View
          style={[
            styles.noteCard,
            sharedLayout.mainCard,
            { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle },
          ]}
        >
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note for this recording…"
            placeholderTextColor={theme.colors.textSecondary}
            style={[styles.noteInput, { color: theme.colors.textPrimary }]}
            multiline={false}
          />
        </View>

        {Boolean(audioUri) && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={handlePlayPause}
            style={[styles.playPauseButton, { alignSelf: 'center', marginTop: 16 }]}
          >
            {isPlaying ? (
              <Ionicons name="pause" size={28} color="#544CD8" />
            ) : (
              <Ionicons name="play" size={28} color="#544CD8" />
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          accessibilityRole="button"
        style={[styles.primaryButton, styles.primaryButtonMargin, !Boolean(audioUri) && styles.primaryButtonDisabled]}
          disabled={!Boolean(audioUri)}
          onPress={() => {
            if (audioUri) {
              if (!user?.uid) return;
              createVoiceIdea(user.uid, audioUri, durationMs).then(() => {
                setSuccessVisible(true);
                if (successTimerRef.current) {
                  clearTimeout(successTimerRef.current);
                }
                successTimerRef.current = setTimeout(() => {
                  setSuccessVisible(false);
                  navigation.navigate('SavedRecordings');
                  successTimerRef.current = null;
                }, 900);
              });
            }
          }}
      >
        <Text style={styles.primaryButtonLabel}>Save</Text>
        </TouchableOpacity>
        </View>
      </View>
      <SuccessPopup visible={successVisible} message="Recording saved successfully." />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  mainBlock: {
    marginTop: 16,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  noteCard: {
    alignSelf: 'center',
    width: '90%',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 16,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  noteInput: {
    fontSize: 16,
    fontWeight: '500',
    minHeight: 44,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1B2F',
    textAlign: 'center',
    marginTop: 16,
  },
  status: {
    fontSize: 13,
    fontWeight: '400',
    color: '#7A8193',
    textAlign: 'center',
    marginTop: 6,
  },
  recordBtn: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    borderWidth: 6,
    borderColor: 'transparent',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  recordInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordText: {
    fontSize: 16,
    fontWeight: '700',
  },
  playPauseButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E4ECF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    marginTop: 16,
    alignSelf: 'center',
    paddingHorizontal: 32,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#544CD8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonMargin: {
    marginTop: 16,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9696E2',
  },
  primaryButtonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
