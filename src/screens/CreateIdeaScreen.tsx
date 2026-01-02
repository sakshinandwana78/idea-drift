import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { IdeasStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { useAuth } from '../auth/AuthContext';
import { createIdea } from '../services/ideasService';

type Props = NativeStackScreenProps<IdeasStackParamList, 'NoteIdea'>;

export const CreateIdeaScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [text, setText] = useState<string>('');
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [audioUri, setAudioUri] = useState<string | undefined>(undefined);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // All capture methods now live on a single screen: text, audio, image
  // Unified Idea model replaces separate Text/Voice/Screenshot screens

  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    }).catch(() => {});
  }, []);

  const pickImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setError('Media permission denied.');
      return;
    }
    // Disable OEM editor so the confusing CROP screen never appears
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  }, []);

  const startRecording = useCallback(async () => {
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== 'granted') {
      setError('Microphone permission denied.');
      return;
    }
    try {
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
    } catch {
      setError('Failed to start recording.');
    }
  }, []);

  const stopRecording = useCallback(async () => {
    try {
      const rec = recordingRef.current;
      if (!rec) return;
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      if (uri) setAudioUri(uri);
    } catch {
      setError('Failed to stop recording.');
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!user?.uid) {
      setError('Please login to save ideas.');
      return;
    }
    if (!text.trim() && !imageUri && !audioUri) {
      setError('Add text, audio, or image to create an idea.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createIdea(user.uid, { text, audioUri, imageUri });
      navigation.goBack();
    } catch {
      setError('Failed to save idea.');
    } finally {
      setSaving(false);
    }
  }, [user?.uid, text, imageUri, audioUri, navigation]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Create Idea</Text>
      <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write your idea..."
          placeholderTextColor={theme.colors.textSecondary}
          style={[styles.textInput, { color: theme.colors.textPrimary }]}
          multiline
        />
        {imageUri ? <Image source={{ uri: imageUri }} style={styles.previewImage} /> : null}
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={pickImage} style={styles.actionBtn}>
            <Feather name="image" size={18} color={theme.colors.textPrimary} />
            <Text style={[styles.actionLabel, { color: theme.colors.textPrimary }]}>
              {imageUri ? 'Change image' : 'Attach image'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={isRecording ? stopRecording : startRecording}
            style={styles.actionBtn}
          >
            <Feather name={isRecording ? 'stop-circle' : 'mic'} size={18} color={theme.colors.textPrimary} />
            <Text style={[styles.actionLabel, { color: theme.colors.textPrimary }]}>
              {isRecording ? 'Stop recording' : audioUri ? 'Re-record audio' : 'Record audio'}
            </Text>
          </Pressable>
        </View>
        {audioUri ? (
          <View style={styles.previewRow}>
            <Feather name="mic" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.previewLabel, { color: theme.colors.textSecondary }]}>Audio attached</Text>
          </View>
        ) : null}
        {error ? <Text style={[styles.errorText, { color: '#B00020' }]}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: '#544CD8', shadowColor: theme.colors.fabShadow }]}
        >
          <Text style={styles.saveLabel}>
            {saving
              ? 'Saving...'
              : imageUri && !text.trim() && !audioUri
              ? 'Attach screenshot'
              : 'Save'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    paddingTop: 8,
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  textInput: {
    minHeight: 120,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  actionLabel: { marginLeft: 8, fontSize: 14, fontWeight: '600' },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginTop: 10,
  },
  previewRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  previewLabel: { marginLeft: 6, fontSize: 12, fontWeight: '600' },
  errorText: { marginTop: 10, fontSize: 13 },
  saveBtn: {
    marginTop: 14,
    alignSelf: 'center',
    width: '92%',
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  saveLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
