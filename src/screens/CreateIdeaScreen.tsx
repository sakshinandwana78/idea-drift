

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Pressable, Vibration, Alert, Image, KeyboardAvoidingView, Platform, Modal, ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { useAuth } from '../auth/AuthContext';
import { app, db } from '../firebase/firebaseConfig';
import { collection, doc, setDoc, getDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'NewIdea'>;

export const CreateIdeaScreen = ({ navigation, route }: Props) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('General');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [attachModalVisible, setAttachModalVisible] = useState<boolean>(false);
  const [dateModalVisible, setDateModalVisible] = useState<boolean>(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState<boolean>(false);
  
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [calMonth, setCalMonth] = useState<number>(new Date().getMonth());
  const [calYear, setCalYear] = useState<number>(new Date().getFullYear());
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const todayLabel = new Date().toLocaleDateString();
  

  const CATEGORIES = ['General', 'Design', 'Product', 'Marketing', 'Tech', 'Growth', 'UX', 'Content', 'Finance', 'Operations'];

  // Remove entrance animations for a clean, professional layout

  useEffect(() => {
    const id = route.params?.id;
    const uid = user?.uid || 'anon';
    if (!id || !uid) return;
    const refDoc = doc(db, 'users', uid, 'ideas', id);
    getDoc(refDoc)
      .then((d) => {
        if (!d.exists()) return;
        const data = d.data() as any;
        setTitle(String(data.title ?? ''));
        setDescription(String(data.description ?? ''));
        setCategory(String(data.category ?? 'General'));
        if (typeof data.createdAt === 'number') {
          const dte = new Date(data.createdAt);
          setSelectedDate(dte);
          setCalMonth(dte.getMonth());
          setCalYear(dte.getFullYear());
        }
      })
      .catch(() => {});
  }, [route.params?.id, user?.uid]);

  const validate = () => {
    if (!title.trim()) {
      setError('Title is required.');
      return false;
    }
    setError('');
    return true;
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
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

  const launchCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Camera permission required' });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uris = result.assets.map(a => a.uri).filter(Boolean) as string[];
      setImageUris(prev => [...prev, ...uris]);
    }
  };

  const launchFiles = async () => {
    Toast.show({ type: 'info', text1: 'File picker not available', text2: 'Use Gallery or Camera' });
  };

  // Bottom sheet removed in simplified form

  const saveIdea = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const uid = user?.uid || 'anon';
      const col = collection(db, 'users', uid, 'ideas');
      const now = Date.now();
      const searchIndex = `${title}`.toLowerCase().trim() + ' ' + `${description}`.toLowerCase().trim();
      const editId = route.params?.id;
      let targetId = editId || undefined;
      if (!targetId) {
        const refDoc = doc(col);
        targetId = refDoc.id;
        const basePayload = {
          title: title.trim(),
          description: description.trim(),
          category,
          createdAt: selectedDate.getTime(),
          updatedAt: now,
          completed: false,
          favorite: false,
          isFavorite: false,
          progress: 0,
          searchIndex,
          userId: uid,
        };
        await setDoc(refDoc, basePayload);
      }
      const storage = getStorage(app);
      const uploadedUrls: string[] = [];
      for (let i = 0; i < imageUris.length; i++) {
        const uri = imageUris[i];
        if (!uri) continue;
        const imageRef = ref(storage, `users/${uid}/ideas/${targetId}/image-${i}.jpg`);
        const resp = await fetch(uri);
        const blob = await resp.blob();
        await uploadBytes(imageRef, blob);
        const url = await getDownloadURL(imageRef);
        uploadedUrls.push(url);
      }
      const firstUrl = uploadedUrls.length > 0 ? uploadedUrls[0] : undefined;
      const targetDoc = doc(db, 'users', uid, 'ideas', String(targetId));
      await setDoc(
        targetDoc,
        {
          title: title.trim(),
          description: description.trim(),
          category,
          imageUrl: firstUrl,
          imageUrls: uploadedUrls.length > 0 ? uploadedUrls : undefined,
          searchIndex,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      Toast.show({ type: 'success', text1: 'Idea saved! ✨' });
      navigation.replace('MainTabs', { screen: 'Home' } as any);
    } catch (e) {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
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
      setIsRecording(false);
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
      setIsRecording(false);
      Toast.show({ type: 'error', text1: 'Processing failed' });
    }
  };

  const fillFromTranscription = (text: string) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    const firstBreak = clean.indexOf('\n') >= 0 ? clean.indexOf('\n') : clean.length;
    let firstSentenceEnd = clean.indexOf('.');
    if (firstSentenceEnd < 0 || firstSentenceEnd > firstBreak) {
      firstSentenceEnd = firstBreak;
    }
    const first = clean.slice(0, Math.max(0, firstSentenceEnd)).trim();
    setDescription(prev => (prev && prev.trim().length > 0 ? `${prev}\n${clean}` : clean));
    setTitle(prev => (prev && prev.trim().length > 0 ? prev : first.slice(0, 80)));
  };

  const transcribeAudio = async (audioUri: string) => {
    try {
      setIsTranscribing(true);
      Toast.show({ type: 'info', text1: 'Converting speech to text...', position: 'top' });
      const key = getOpenAIKey();
      if (!key) {
        setIsTranscribing(false);
        Toast.show({ type: 'error', text1: 'OpenAI API key missing' });
        return;
      }
      const form = new FormData();
      const lower = (audioUri || '').toLowerCase();
      const isCAF = lower.endsWith('.caf');
      const fileType = isCAF ? 'audio/x-caf' : 'audio/m4a';
      const fileName = isCAF ? 'note.caf' : 'recording.m4a';
      form.append('file', { uri: audioUri, type: fileType, name: fileName } as any);
      form.append('model', 'whisper-1');
      form.append('language', 'hi');
      form.append('response_format', 'json');
      const resp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}` },
        body: form,
      });
      const data = await resp.json();
      if (!resp.ok) {
        setIsTranscribing(false);
        Toast.show({ type: 'error', text1: 'Transcription failed', text2: data?.error?.message || 'Please try again' });
        return;
      }
      const t = typeof data?.text === 'string' ? data.text : '';
      fillFromTranscription(t);
      setIsTranscribing(false);
      Toast.show({ type: 'success', text1: 'Text filled from voice' });
    } catch {
      setIsTranscribing(false);
      Toast.show({ type: 'error', text1: 'Transcription failed', text2: 'Please try again' });
    }
  };

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) {
        clearTimeout(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      const cleanup = async () => {
        try {
          const rec = recordingRef.current;
          if (rec) {
            try {
              await rec.stopAndUnloadAsync();
            } catch {}
            recordingRef.current = null;
          }
        } catch {}
      };
      cleanup();
    };
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#f3f5ff', paddingTop: 0, paddingBottom:10 }]}>
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }}>
          <View style={styles.content}>
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Title</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="bulb-outline" size={18} color="#3d60d5" style={styles.iconLeft} />
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Enter your idea title"
                    placeholderTextColor="#9ca3af"
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Description</Text>
                <View style={styles.inputRowTall}>
                  <Ionicons name="create-outline" size={18} color="#3d60d5" style={styles.iconLeft} />
                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Describe your idea"
                    placeholderTextColor="#9ca3af"
                    style={styles.textareaFixed}
                    multiline
                    scrollEnabled
                    maxLength={500}
                    textAlignVertical="top"
                  />
                </View>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Category</Text>
                <Pressable accessibilityRole="button" onPress={() => setCategoryModalVisible(true)} style={[styles.inputRow, styles.smallRow, { position: 'relative' }]}>
                  <Ionicons name="pricetag-outline" size={18} color="#3d60d5" style={styles.iconLeft} />
                  <Text style={styles.dateFieldText}>&nbsp;{category}</Text>
                  <Ionicons name="chevron-down" size={16} color="#9CA3AF" style={styles.chevronIcon} />
                </Pressable>
                <View style={{ marginTop: 8 }}>
                  <View style={styles.categoryGrid}>
                    {CATEGORIES.map((c) => {
                      const active = c === category;
                      return (
                        <Pressable
                          key={c}
                          onPress={() => setCategory(c)}
                          android_ripple={{ color: 'rgba(25,118,210,0.12)', borderless: false }}
                          style={[styles.categoryChip, active && styles.categoryChipActive]}
                        >
                          <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{c}</Text>
                        </Pressable>
                      );
                    })}
              </View>
          </View>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Add Image</Text>
                <Pressable accessibilityRole="button" onPress={() => setAttachModalVisible(true)} style={[styles.inputRow, styles.smallRow]}>
                  <Ionicons name="images-outline" size={18} color="#3d60d5" style={styles.iconLeft} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    {imageUris.length > 0 ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Image source={{ uri: imageUris[0] }} style={styles.thumbTiny} />
                        <Text style={styles.actionFieldText}>Image selected</Text>
                      </View>
                    ) : (
                      <Text style={styles.placeholderText}>Add image</Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={pickImage} activeOpacity={0.8} style={styles.plusIconRight}>
                    <Ionicons name="add-outline" size={20} color="#3d60d5" />
                  </TouchableOpacity>
                </Pressable>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Date</Text>
                <Pressable accessibilityRole="button" onPress={() => setDateModalVisible(true)} style={[styles.inputRow, styles.smallRow, { position: 'relative' }]}>
                  <Ionicons name="calendar-outline" size={18} color="#3d60d5" style={styles.iconLeft} />
                  <Text style={styles.dateFieldText}>
                    {selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#9CA3AF" style={styles.chevronIcon} />
                </Pressable>
              </View>
              <View style={styles.bottomActions}>
                <View style={styles.saveContainer}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={saveIdea}
                    disabled={saving || title.trim().length === 0}
                    style={({ pressed }) => [
                      styles.savePressable,
                      { opacity: saving || title.trim().length === 0 ? 0.7 : 1 },
                      pressed ? { elevation: 12, transform: [{ scale: 0.98 }] } : null,
                    ]}
                    android_ripple={{ color: 'rgba(99,102,241,0.2)' }}
                    onPressIn={() => Vibration.vibrate(10)}
                  >
                    <LinearGradient colors={['#3d60d5', '#3348b8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveButtonGradient}>
                      <Text style={styles.saveBtnLabel}>{saving ? 'Saving...' : 'Submit'}</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
                <View style={styles.micWrap}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={isRecording ? stopVoiceRecording : startVoiceRecording}
                    style={({ pressed }) => [
                      styles.micPill,
                      pressed ? { transform: [{ scale: 0.98 }] } : null,
                    ]}
                    android_ripple={{ color: 'rgba(255,68,68,0.25)' }}
                  >
                    <Ionicons name={isRecording ? 'stop' : 'mic'} size={20} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>

          </View>
          

          

        

        <Modal visible={attachModalVisible} transparent animationType="fade" statusBarTranslucent>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { shadowColor: theme.colors.fabShadow }]}>
              <Text style={styles.modalTitle}>Add images</Text>
              <View style={styles.modalRow}>
                <TouchableOpacity style={styles.modalBtn} onPress={() => { setAttachModalVisible(false); pickImage(); }} activeOpacity={0.9}>
                  <Ionicons name="images-outline" size={18} color="#233DFF" />
                  <Text style={styles.modalBtnText}>Gallery</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalBtn} onPress={() => { setAttachModalVisible(false); launchCamera(); }} activeOpacity={0.9}>
                  <Ionicons name="camera-outline" size={18} color="#233DFF" />
                  <Text style={styles.modalBtnText}>Camera</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.modalClose} onPress={() => setAttachModalVisible(false)} activeOpacity={0.8}>
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={categoryModalVisible} transparent animationType="fade" statusBarTranslucent>
          <View style={styles.modalBackdrop}>
            <View style={styles.categoryModalCard}>
              <View style={styles.catModalHeader}>
                <Text style={styles.catModalTitle}>Select category</Text>
                <Pressable accessibilityRole="button" onPress={() => setCategoryModalVisible(false)} style={styles.catModalClose}>
                  <Ionicons name="close" size={20} color="#1A1A1A" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={[styles.chipGrid, { paddingHorizontal: 20, paddingBottom: 20, gap: 8 }]}>
                {CATEGORIES.map((c) => {
                  const active = c === category;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => { setCategory(c); setCategoryModalVisible(false); }}
                      android_ripple={{ color: 'rgba(25,118,210,0.12)', borderless: false }}
                      style={[styles.categoryChip, active && styles.categoryChipActive]}
                    >
                      <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{c}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>

        <Modal visible={dateModalVisible} transparent animationType="fade" statusBarTranslucent>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { shadowColor: theme.colors.fabShadow }]}>
              <View style={styles.calHeaderRow}>
                <Pressable accessibilityRole="button" onPress={() => { const m = calMonth === 0 ? 11 : calMonth - 1; const y = calMonth === 0 ? calYear - 1 : calYear; setCalMonth(m); setCalYear(y); }} style={styles.calNavBtn}>
                  <Ionicons name="chevron-back" size={18} color="#233DFF" />
                </Pressable>
                <Text style={styles.calTitle}>{new Date(calYear, calMonth, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' })}</Text>
                <Pressable accessibilityRole="button" onPress={() => { const m = calMonth === 11 ? 0 : calMonth + 1; const y = calMonth === 11 ? calYear + 1 : calYear; setCalMonth(m); setCalYear(y); }} style={styles.calNavBtn}>
                  <Ionicons name="chevron-forward" size={18} color="#233DFF" />
                </Pressable>
              </View>
              <View style={styles.calWeekRow}>
                {['S','M','T','W','T','F','S'].map((d) => (
                  <Text key={d} style={styles.calWeekLabel}>{d}</Text>
                ))}
              </View>
              <View style={styles.calGrid}>
                {Array.from({ length: new Date(calYear, calMonth, 1).getDay() }, () => 0).map((_, idx) => (
                  <View key={`b-${idx}`} style={styles.calCellBlank} />
                ))}
                {Array.from({ length: new Date(calYear, calMonth + 1, 0).getDate() }, (_, i) => i + 1).map((day) => {
                  const isSel =
                    selectedDate.getFullYear() === calYear &&
                    selectedDate.getMonth() === calMonth &&
                    selectedDate.getDate() === day;
                  return (
                    <Pressable
                      key={`d-${day}`}
                      onPress={() => { const d = new Date(calYear, calMonth, day); setSelectedDate(d); setDateModalVisible(false); }}
                      style={[styles.calCell, isSel && styles.calCellActive]}
                    >
                      <Text style={[styles.calCellText, isSel && { color: '#FFFFFF' }]}>{day}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <TouchableOpacity style={styles.modalClose} onPress={() => setDateModalVisible(false)} activeOpacity={0.8}>
                <Text style={styles.modalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex1: { flex: 1 },
  content: { padding: 20, paddingTop: 4 },
  screen: { flex: 1, backgroundColor: '#F3F5FF', paddingHorizontal: 20, paddingTop: 28 },
  gradientBox: { borderRadius: 18, padding: 1, marginBottom: 20 },
  fieldBlock: { marginBottom: 12 },
  inputRow: {
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  smallRow: {
    height: 40,
  },
  inputRowTall: {
    minHeight: 72,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  textInput: { flex: 1, fontSize: 16, fontWeight: '500', color: '#1F2937', paddingVertical: 0 },
  textArea: { flex: 1, fontSize: 16, fontWeight: '500', color: '#1F2937', paddingVertical: 0, minHeight: 72 },
  textareaFixed: {
    flex: 1,
    minHeight: 72,
    maxHeight: 72,
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    paddingHorizontal: 8,
    paddingVertical: 4,
    textAlignVertical: 'top',
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    minHeight: 44,
  },
  inputCardCompact: {
    height: 44,
  },
  inputCardMedium: {
    height: 52,
  },
  inputCardTall: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 90,
    marginBottom: 12,
  },
  inputCardGrid: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 12,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 8 },
  categoryChip: {
    flexBasis: '32%',
    height: 32,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  categoryChipActive: { backgroundColor: '#E3F2FD', borderColor: '#3d60d5', borderWidth: 2 },
  categoryChipText: { fontSize: 13, lineHeight: 16, color: '#374151', fontWeight: '600' },
  categoryChipTextActive: { color: '#1E40AF', fontWeight: '700' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  headerBack: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#1F2937', flex: 1, textAlign: 'center' },
  
  
  glassInner: {
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.40)',
  },
  glassInnerBare: {
    height: 56,
    borderRadius: 16,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  glowBox: {
    borderColor: 'rgba(61,96,213,0.35)',
    shadowColor: '#3d60d5',
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  iconLeft: { marginRight: 12 },
  inputBare: { flex: 1, height: 40, fontSize: 15, color: '#1F2937', paddingHorizontal: 0, paddingVertical: 0 },
  glassInnerTall: {
    minHeight: 120,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 10,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.40)',
  },
  glassInnerBareTall: {
    minHeight: 120,
    borderRadius: 16,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingVertical: 0,
  },
  textareaBare: { flex: 1, height: 90, fontSize: 15, color: '#1F2937', paddingHorizontal: 0, paddingVertical: 0 },
  glassInnerCategory: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 12,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.40)',
  },
  categoryBare: {
    borderRadius: 16,
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
    paddingVertical: 0,
  },
  glassInnerRow: {
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.40)',
  },
  rowBare: {
    height: 48,
    borderRadius: 16,
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  outlinedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  fieldLabel: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8, fontFamily: 'Poppins-Medium' },
  input: { height: 56, fontSize: 17, fontWeight: '400', color: '#1A1A1A' },
  inputCompact: { height: 48, fontSize: 16, fontWeight: '400', color: '#1F2937' },
  inputLarge: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '400',
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  helperRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  helperText: { fontSize: 13, color: '#6B7280' },
  counterText: { fontSize: 12, color: '#757575' },
  textarea: { minHeight: 144, fontSize: 17, fontWeight: '400', color: '#1A1A1A' },
  textareaCompact: { minHeight: 140, fontSize: 16, fontWeight: '400', color: '#1F2937' },
  textareaLarge: {
    minHeight: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    fontWeight: '400',
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  
  previewRow: { paddingTop: 8 },
  imageField: {
    height: 68,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    marginBottom: 16,
    paddingLeft: 16,
    paddingRight: 100,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  imageFieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  imageFieldLabel: { fontSize: 15, color: '#6B7280', flex: 1, marginLeft: 12 },
  imagePlusIcon: { position: 'absolute', right: 16, top: '50%', transform: [{ translateY: -11 }], zIndex: 1, width: 22, height: 22 },
  imageInput: { height: 52, paddingHorizontal: 16, paddingRight: 44, fontSize: 16, color: '#1F2937' },
  imageInputExpanded: { height: 68, paddingHorizontal: 16, paddingRight: 100, fontSize: 16, color: '#1F2937' },
  plusIconContainer: { position: 'absolute', right: 16, top: '50%', transform: [{ translateY: -11 }], width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  galleryIconContainer: { position: 'absolute', right: 64, top: '50%', transform: [{ translateY: -10 }], width: 40, height: 40, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  imageRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  galleryIcon: { marginRight: 10 },
  plusIconRight: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F0F4FF', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  placeholderText: { fontSize: 16, fontWeight: '500', color: '#9CA3AF' },
  thumbMedium: { width: 44, height: 44, borderRadius: 12, marginRight: 8 },
  chipCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chipRowNoScroll: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'nowrap', marginBottom: 12, maxWidth: '100%' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12, maxWidth: '100%' },
  chip: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  chipCompact: {
    height: 40,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    overflow: 'visible',
  },
  chipGridItem: { width: '48%' },
  categoryModalFull: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
  },
  catModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  catModalTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
  catModalClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6' },
  categoryLabel: { fontSize: 13 },
  categoryLabelCompact: { fontSize: 13, lineHeight: 18 },
  filledField: {
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 24,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 32,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    paddingHorizontal: 14,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  dateText: { color: '#10B981', fontSize: 14, fontWeight: '500' },
  editIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  micFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  thumbSmall: { width: 32, height: 32, borderRadius: 8, marginLeft: 8 },
  thumbTiny: { width: 24, height: 24, borderRadius: 6, marginRight: 8 },
  bottomActions: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 0,
  },
  saveContainer: { width: '70%' },
  micWrap: { width: '30%', alignItems: 'flex-end', justifyContent: 'center', marginLeft: 12 },
  saveBtnLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  savePressable: {
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  saveButtonGradient: { flex: 1, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  micPill: {
    width: '100%',
    height: 52,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF4444',
    elevation: 6,
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  saveButton: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  micCircle: {
    width: 64,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    elevation: 6,
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  
  actionField: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    marginBottom: 20,
  },
  actionFieldText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  actionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' },
  dateField: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    marginBottom: 20,
  },
  dateFieldText: { fontSize: 15, color: '#1F2937', fontWeight: '500' },
  dateIcon: { },
  chevronIcon: { position: 'absolute', right: 12, top: '50%', transform: [{ translateY: -9 }] },
  calHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  calTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  calNavBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E5E7EB' },
  calWeekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  calWeekLabel: { width: 32, textAlign: 'center', color: '#6B7280', fontWeight: '700' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  calCell: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  calCellActive: { backgroundColor: '#233DFF', borderColor: '#233DFF' },
  calCellBlank: { width: 32, height: 32, marginBottom: 8 },
  calCellText: { color: '#1A1A1A', fontSize: 13, fontWeight: '700' },
  sheetRoot: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', marginBottom: 12 },
  sheetDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.08)', marginVertical: 6 },
  sheetItem: { height: 80, flexDirection: 'row', alignItems: 'center', gap: 16 },
  sheetItemText: { fontSize: 16, color: '#1A1A1A', fontWeight: '500' },
  sheetCancel: { alignItems: 'center', justifyContent: 'center', height: 48 },
  sheetCancelText: { fontSize: 15, color: '#6366F1', fontWeight: '700' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    maxWidth: 360,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  categoryModalCard: {
    height: '70%',
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingTop: 60,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', marginBottom: 12 },
  modalRow: { flexDirection: 'row', gap: 12 },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  modalBtnText: { fontSize: 14, fontWeight: '700', color: '#233DFF' },
  modalClose: { marginTop: 12, alignSelf: 'flex-end' },
  modalCloseText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
});
