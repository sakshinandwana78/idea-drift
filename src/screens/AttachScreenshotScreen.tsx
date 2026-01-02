import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Image, Modal, Pressable, Alert, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAppState } from '../state/AppState';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { sharedLayout } from './sharedLayout';

type Props = NativeStackScreenProps<any>;

export const AttachScreenshotScreen = ({ navigation }: Props) => {
  const { theme } = useTheme();
  const { addIdea } = useAppState();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState<boolean>(false);

  const pickFromGallery = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please allow access to your photos to attach an image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        // Disable OEM editor so CROP confirmation UI never appears
        allowsEditing: false,
        quality: 0.9,
        allowsMultipleSelection: false,
        exif: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
      setPickerVisible(false);
    } catch (e) {
      setPickerVisible(false);
    }
  }, []);

  const takePhoto = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please allow camera access to take a photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        // Disable OEM editor so CROP confirmation UI never appears
        allowsEditing: false,
        quality: 0.9,
        exif: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
      setPickerVisible(false);
    } catch (e) {
      setPickerVisible(false);
    }
  }, []);

  const chooseFromFilesPlaceholder = useCallback(() => {
    Alert.alert('Coming soon', 'File picker will be added later.');
  }, []);
  return (
    <View style={sharedLayout.screen}>
      <View style={sharedLayout.content}>
        <Text style={styles.title}>Attach a screenshot</Text>
        <Text style={styles.subtitle}>
          Attach any screenshot, mockup, or image as a visual note.
        </Text>

        <View style={styles.mainBlock}>
          <View
            style={[
              styles.previewCard,
              sharedLayout.mainCard,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle },
            ]}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <View style={styles.emptyWrap}>
                <Feather name="image" size={28} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  No image selected yet
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.primaryButton}
            onPress={() => setPickerVisible(true)}
          >
            <Text style={styles.primaryButtonLabel}>Attach image</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.primaryButton, styles.primaryButtonMargin, !Boolean(imageUri) && styles.primaryButtonDisabled]}
            disabled={!Boolean(imageUri)}
            onPress={() => {
              if (imageUri) {
                const finalText = 'Screenshot';
                addIdea({ text: finalText, imageUri });
                navigation.navigate('IdeasHub');
              }
            }}
          >
            <Text style={styles.primaryButtonLabel}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={pickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => setPickerVisible(false)}
          style={styles.modalBackdrop}
        >
          <View />
        </Pressable>
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.handle} />
          <Pressable
            accessibilityRole="button"
            onPress={takePhoto}
            style={styles.modalRow}
          >
            <Feather name="camera" size={20} color={theme.colors.textPrimary} />
            <Text style={[styles.modalText, { color: theme.colors.textPrimary }]}>
              Take photo
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={pickFromGallery}
            style={styles.modalRow}
          >
            <Feather name="image" size={20} color={theme.colors.textPrimary} />
            <Text style={[styles.modalText, { color: theme.colors.textPrimary }]}>
              Choose from gallery
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={chooseFromFilesPlaceholder}
            style={styles.modalRow}
          >
            <Feather name="folder" size={20} color={theme.colors.textPrimary} />
            <Text style={[styles.modalText, { color: theme.colors.textPrimary }]}>
              Choose from files
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPickerVisible(false)}
            style={[styles.modalRow, styles.modalCancel]}
          >
            <Feather name="x" size={20} color={theme.colors.textSecondary} />
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    color: '#1A1B2F',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    textAlign: 'center',
    color: '#7A8193',
    marginBottom: 16,
  },
  mainBlock: {
    marginTop: 16,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    alignSelf: 'center',
    width: '90%',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 8,
    borderWidth: 1,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B7AEE3',
    marginBottom: 10,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  modalText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalCancel: {
    marginTop: 8,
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
  primaryButtonMargin: {
    marginTop: 16,
  },
  primaryButtonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
