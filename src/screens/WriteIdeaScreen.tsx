import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Animated, Image, ScrollView } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';
import { sharedLayout } from './sharedLayout';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../auth/AuthContext';
import { createNoteIdea } from '../services/ideasService';
import { IdeasStackParamList } from '../navigation/types';
import { SuccessPopup } from '../components/Popup';
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<IdeasStackParamList, 'NoteIdea'>;

export const WriteIdeaScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const [text, setText] = useState<string>('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const inputRef = useRef<TextInput>(null);
  const saveScale = useRef(new Animated.Value(1)).current;
  const { user } = useAuth();
  const [successVisible, setSuccessVisible] = useState<boolean>(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const disabled = text.trim().length === 0;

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

  const handleSavePress = async () => {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    Animated.sequence([
      Animated.timing(saveScale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(saveScale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(async () => {
      if (!user?.uid) return;
      try {
        await createNoteIdea(user.uid, trimmed, imageUris);
        setText('');
        setImageUris([]);
        setSuccessVisible(true);
        Toast.show({
          type: 'success',
          text1: 'Idea saved successfully!',
          text2: 'Your note is safely stored ✨',
          position: 'top',
          visibilityTime: 3000,
        });
        if (successTimerRef.current) {
          clearTimeout(successTimerRef.current);
        }
        successTimerRef.current = setTimeout(() => {
          setSuccessVisible(false);
          navigation.navigate('SavedNotes');
          successTimerRef.current = null;
        }, 900);
      } catch (e) {}
    });
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      return;
    }
    /* Screenshots are attached from NoteIdea only */
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
      allowsMultipleSelection: true,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      // Multiple images supported; fallback to single on platforms that return one
      const uris = result.assets.map(a => a.uri).filter(Boolean) as string[];
      setImageUris(prev => [...prev, ...uris]);
    }
  };
  const removeImageAt = (index: number) => {
    setImageUris(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <View style={sharedLayout.screen}>
      <View style={sharedLayout.content}>
        <View style={styles.editorBlock}>
          <View
            style={[
              styles.textAreaCard,
              sharedLayout.mainCard,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle },
            ]}
          >
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={setText}
              placeholder="Note your idea..."
              placeholderTextColor="#7A8193"
              style={styles.textInput}
              multiline
              scrollEnabled
              textAlignVertical="top"
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
            />
            {/* Camera icon attaches screenshot from gallery */}
            <TouchableOpacity accessibilityRole="button" onPress={pickImage} style={styles.cameraButton}>
              {/* Positioned absolutely to anchor at bottom-right inside the card */}
              <Ionicons name="camera-outline" size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
          </View>
          {imageUris.length > 0 ? (
            <View style={styles.thumbScrollRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {imageUris.map((uri, idx) => (
                  <View key={`${uri}-${idx}`} style={styles.thumbWrap}>
                    <Image source={{ uri }} style={styles.thumb} />
                    <TouchableOpacity accessibilityRole="button" onPress={() => removeImageAt(idx)} style={styles.thumbRemove}>
                      <Feather name="x" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}
        </View>

        <Animated.View style={{ transform: [{ scale: saveScale }] }}>
          <TouchableOpacity
            style={[styles.primaryButton, disabled && styles.primaryButtonDisabled]}
            onPress={handleSavePress}
          >
            <Text style={styles.primaryButtonLabel}>Save</Text>
          </TouchableOpacity>
        </Animated.View>

      </View>
      <SuccessPopup visible={successVisible} message="Idea saved successfully." />
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  editorBlock: {
    marginTop: 16,
  },
  textAreaCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  textInput: {
    minHeight: 240,
    fontSize: 16,
    lineHeight: 22,
    color: '#1A1B2F',
    paddingRight: 48,
  },
  cameraButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E4ECF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbScrollRow: { marginTop: 8 },
  thumbWrap: { marginRight: 8 },
  thumb: { width: 56, height: 56, borderRadius: 8 },
  thumbRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#544CD8',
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
  primaryButtonDisabled: {
    backgroundColor: '#9696E2',
  },
  primaryButtonLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
