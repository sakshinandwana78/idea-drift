import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Animated, Image, ScrollView } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { useAuth } from '../auth/AuthContext';
import { createNoteIdea } from '../services/ideasService';
import { IdeasStackParamList } from '../navigation/types';
import { SuccessPopup } from '../components/Popup';
import Toast from 'react-native-toast-message';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<IdeasStackParamList, 'NoteIdea'>;

export const WriteIdeaScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState<string>('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [captureDate, setCaptureDate] = useState<number>(Date.now());
  const [titleFocused, setTitleFocused] = useState<boolean>(false);
  const [contentFocused, setContentFocused] = useState<boolean>(false);
  const inputRef = useRef<TextInput>(null);
  const savePulse = useRef(new Animated.Value(1)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const subtitleAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const { user } = useAuth();
  const [successVisible, setSuccessVisible] = useState<boolean>(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fabTop, setFabTop] = useState<number | undefined>(undefined);

  const disabled = content.trim().length === 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: 'NOTE IDEA',
      headerTintColor: '#FFFFFF',
      headerStyle: { backgroundColor: '#544CD8' },
      headerTitleStyle: { fontSize: 18, fontWeight: '600' },
    });
  }, [navigation]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(titleAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(subtitleAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(contentAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(savePulse, { toValue: 1.03, duration: 800, useNativeDriver: true }),
        Animated.timing(savePulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const saveIdea = async () => {
    if (!user?.uid) return;
    const trimmedContent = content.trim();
    if (trimmedContent.length === 0) return;
    try {
      await createNoteIdea(user.uid, {
        text: trimmedContent,
        title: title.trim() || undefined,
        tags,
        priority,
        captureDate,
        imageUris,
      });
      setTitle('');
      setContent('');
      setTags([]);
      setPriority('medium');
      setImageUris([]);
      setCaptureDate(Date.now());
      setSuccessVisible(true);
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
      successTimerRef.current = setTimeout(() => {
        setSuccessVisible(false);
        navigation.navigate('SavedNotes');
        successTimerRef.current = null;
      }, 500);
      Toast.show({
        type: 'success',
        text1: 'Idea saved successfully!',
        position: 'top',
        visibilityTime: 2000,
      });
    } catch {}
  };

  const startVoiceRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Microphone permission required' });
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      if (recordTimerRef.current) {
        clearTimeout(recordTimerRef.current);
      }
      recordTimerRef.current = setTimeout(async () => {
        await stopVoiceRecording();
      }, 5000);
    } catch {
      Toast.show({ type: 'error', text1: 'Recording failed' });
    }
  };

  const stopVoiceRecording = async () => {
    try {
      if (recordTimerRef.current) {
        clearTimeout(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      const rec = recordingRef.current;
      if (!rec) return;
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      if (uri) await transcribeAudio(uri);
    } catch {
      Toast.show({ type: 'error', text1: 'Processing failed' });
    }
  };

  const getOpenAIKey = (): string | null => {
    const env = (process as any)?.env;
    const k = env?.EXPO_PUBLIC_OPENAI_API_KEY;
    if (typeof k === 'string' && k.trim().length > 0) {
      return k;
    }
    return null;
  };

  const fillFromTranscription = (t: string) => {
    const clean = String(t || '').trim();
    if (!clean) return;
    const firstBreak = clean.indexOf('\n') >= 0 ? clean.indexOf('\n') : clean.length;
    let firstSentenceEnd = clean.indexOf('.');
    if (firstSentenceEnd < 0 || firstSentenceEnd > firstBreak) {
      firstSentenceEnd = firstBreak;
    }
    const first = clean.slice(0, Math.max(0, firstSentenceEnd)).trim();
    setContent(prev => (prev && prev.trim().length > 0 ? `${prev}\n${clean}` : clean));
    setTitle(prev => (prev && prev.trim().length > 0 ? prev : first.slice(0, 80)));
  };

  const transcribeAudio = async (audioUri: string) => {
    try {
      Toast.show({ type: 'info', text1: 'Converting speech to text...', position: 'top' });
      const key = getOpenAIKey();
      if (!key) {
        Toast.show({ type: 'error', text1: 'OpenAI API key missing' });
        return;
      }
      const lower = (audioUri || '').toLowerCase();
      const isCAF = lower.endsWith('.caf');
      const fileType = isCAF ? 'audio/x-caf' : 'audio/m4a';
      const fileName = isCAF ? 'note.caf' : 'note.m4a';
      const form = new FormData();
      form.append('file', {
        uri: audioUri,
        name: fileName,
        type: fileType,
      } as any);
      form.append('model', 'whisper-1');
      form.append('language', 'hi');
      form.append('response_format', 'json');
      const resp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
        },
        body: form,
      });
      const data = await resp.json();
      if (!resp.ok) {
        Toast.show({ type: 'error', text1: 'Transcription failed', text2: data?.error?.message || 'Please try again' });
        return;
      }
      const t = typeof data?.text === 'string' ? data.text : '';
      fillFromTranscription(t);
      Toast.show({
        type: 'success',
        text1: 'Transcribed successfully',
        position: 'top',
      });
    } catch {
      Toast.show({ type: 'error', text1: 'Transcription failed', text2: 'Please try again' });
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
      allowsMultipleSelection: true,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uris = result.assets.map(a => a.uri).filter(Boolean) as string[];
      setImageUris(prev => [...prev, ...uris]);
    }
  };
  const removeImageAt = (index: number) => {
    setImageUris(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <LinearGradient colors={['#F8FAFC', '#E2E8F0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.formContainer} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ opacity: titleAnim, transform: [{ translateY: titleAnim.interpolate({ inputRange: [0,1], outputRange: [12,0] }) }] }}>
          <Text style={styles.title}>What's your idea?</Text>
        </Animated.View>
        <Animated.View style={{ opacity: subtitleAnim, transform: [{ translateY: subtitleAnim.interpolate({ inputRange: [0,1], outputRange: [12,0] }) }] }}>
          <Text style={styles.subtitle}>Capture your thoughts instantly</Text>
        </Animated.View>

        {titleFocused ? (
          <LinearGradient colors={['#667EEA', '#764BA2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientBorder}>
            <View style={[styles.titleInputWrap, { backgroundColor: '#FFFFFF' }]}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Title your idea"
                placeholderTextColor="#64748B"
                style={styles.titleInput}
                onFocus={() => setTitleFocused(true)}
                onBlur={() => setTitleFocused(false)}
              />
            </View>
          </LinearGradient>
        ) : (
          <View style={[styles.titleInputWrap, { borderColor: 'rgba(99,102,241,0.15)', backgroundColor: '#FFFFFF' }]}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title your idea"
              placeholderTextColor="#64748B"
              style={styles.titleInput}
              onFocus={() => setTitleFocused(true)}
              onBlur={() => setTitleFocused(false)}
            />
          </View>
        )}

        <Animated.View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            const h = e.nativeEvent.layout.height;
            setFabTop(y + h + 20);
          }}
          style={{ opacity: contentAnim, transform: [{ translateY: contentAnim.interpolate({ inputRange: [0,1], outputRange: [12,0] }) }] }}
        >
          {contentFocused ? (
            <LinearGradient colors={['#667EEA', '#764BA2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientBorder}>
              <View style={[styles.contentWrap, { backgroundColor: '#FFFFFF' }]}>
                <TextInput
                  ref={inputRef}
                  value={content}
                  onChangeText={setContent}
                  placeholder="Start writing your idea..."
                  placeholderTextColor="#64748B"
                  style={styles.contentInput}
                  multiline
                  scrollEnabled
                  textAlignVertical="top"
                  onFocus={() => setContentFocused(true)}
                  onBlur={() => setContentFocused(false)}
                />
              </View>
            </LinearGradient>
          ) : (
            <View style={[styles.contentWrap, { borderColor: 'rgba(99,102,241,0.15)', backgroundColor: '#FFFFFF' }]}>
              <TextInput
                ref={inputRef}
                value={content}
                onChangeText={setContent}
                placeholder="Start writing your idea..."
                placeholderTextColor="#64748B"
                style={styles.contentInput}
                multiline
                scrollEnabled
                textAlignVertical="top"
                onFocus={() => setContentFocused(true)}
                onBlur={() => setContentFocused(false)}
              />
            </View>
          )}
        </Animated.View>

        <TouchableOpacity onPress={pickImage} style={[styles.bigPlusFab, fabTop ? { position: 'absolute', top: fabTop, right: 24 } : { alignSelf: 'flex-end', marginTop: 24 }]}>
          <LinearGradient colors={['#667EEA', '#764BA2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bigPlusGradient}>
            <Feather name="plus" size={28} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>

        {imageUris.length > 0 ? (
          <View style={{ marginTop: 24 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {imageUris.map((uri, idx) => (
                <View key={`${uri}-${idx}`} style={styles.thumbWrap}>
                  <Image source={{ uri }} style={styles.thumb} />
                  <TouchableOpacity onPress={() => removeImageAt(idx)} style={styles.thumbRemove}>
                    <Feather name="x" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.capturedBadge}>
              <Text style={styles.capturedBadgeText}>Captured today</Text>
            </View>
        </View>
      </View>

      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {tags.map((t, i) => (
            <View key={`${t}-${i}`} style={styles.tagChip}>
              <Text style={styles.tagText}>#{t}</Text>
            </View>
          ))}
        </View>
        <View style={[styles.tagInputWrap, { borderColor: 'rgba(99,102,241,0.15)', backgroundColor: '#FFFFFF' }]}>
          <TextInput
            placeholder="Add tags"
            placeholderTextColor="#64748B"
            style={styles.tagInput}
            value={tagDraft}
            onChangeText={setTagDraft}
            onSubmitEditing={(e) => {
                const v = String(tagDraft || '').trim().replace(/^#/, '');
                if (!v) return;
                setTags(prev => Array.from(new Set([...prev, v])));
                setTagDraft('');
            }}
          />
        </View>
      </View>

        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row' }}>
            {(['low', 'medium', 'high'] as const).map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setPriority(p)}
                style={[
                  styles.prioritySeg,
                  { borderColor: p === priority ? '#10B981' : 'rgba(99,102,241,0.15)', backgroundColor: p === priority ? '#E6FFF5' : '#FFFFFF' },
                ]}
              >
                <Text style={[styles.priorityLabel, { color: '#065F46' }]}>{p === 'low' ? 'Low' : p === 'medium' ? 'Medium' : 'High'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      <Animated.View style={[styles.saveButtonWrap, { transform: [{ scale: savePulse }] }]}>
        <TouchableOpacity disabled={disabled} onPress={saveIdea} style={[styles.saveButton, disabled && { opacity: 0.7 }]}>
          <LinearGradient colors={['#10B981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveGradient}>
            <Text style={styles.saveText}>Save Idea</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      <SuccessPopup visible={successVisible} message="Idea saved successfully." />
      <TouchableOpacity
        accessibilityRole="button"
        onPress={isRecording ? stopVoiceRecording : startVoiceRecording}
        style={[styles.micFab, { backgroundColor: isRecording ? '#EF4444' : '#10B981' }]}
      >
        <Ionicons name={isRecording ? 'stop' : 'mic'} size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  formContainer: { paddingHorizontal: 28, paddingTop: 0, paddingBottom: 180 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: 0.3, color: '#1A202C', marginTop: 24 },
  subtitle: { fontSize: 15, color: '#64748B', marginTop: 8 },
  gradientBorder: { borderRadius: 25, padding: 1, marginTop: 32 },
  titleInputWrap: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, height: 56, justifyContent: 'center' },
  titleInput: { fontSize: 17, color: '#1A202C' },
  contentWrap: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 14, marginTop: 24 },
  contentInput: { minHeight: 300, fontSize: 17, lineHeight: 26, color: '#1A202C', paddingRight: 72 },
  bigPlusFab: { width: 64, height: 64, borderRadius: 32, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12, overflow: 'hidden' },
  bigPlusGradient: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  thumbWrap: { marginRight: 8 },
  thumb: { width: 56, height: 56, borderRadius: 8 },
  thumbRemove: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#544CD8', alignItems: 'center', justifyContent: 'center' },
  capturedBadge: { alignSelf: 'flex-start', backgroundColor: '#E6FFF5', borderColor: '#10B981', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  capturedBadgeText: { color: '#065F46', fontWeight: '700', fontSize: 12 },
  tagChip: { backgroundColor: '#EEF2FF', borderColor: '#DDE3FF', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8 },
  tagText: { color: '#334155', fontWeight: '600', fontSize: 12 },
  tagInputWrap: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8 },
  tagInput: { fontSize: 16, color: '#1A202C' },
  prioritySeg: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, borderWidth: 1, marginRight: 8 },
  priorityLabel: { fontSize: 13, fontWeight: '700' },
  saveButtonWrap: { position: 'absolute', left: 16, right: 16, bottom: 110 },
  saveButton: { height: 60, borderRadius: 30, overflow: 'hidden', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 16 },
  saveGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  micFab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
});
