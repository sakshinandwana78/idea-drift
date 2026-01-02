import React, { useMemo, useRef, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { IdeasListScreen } from '../screens/IdeasListScreen';
import { WriteIdeaScreen } from '../screens/WriteIdeaScreen';
import { RecordVoiceScreen } from '../screens/RecordVoiceScreen';
import { IdeaDetailScreen } from '../screens/IdeaDetailScreen';
import type { MainTabParamList, IdeasStackParamList } from './types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Pressable, StyleSheet, Modal, Text, Image, TouchableOpacity, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SavedNotesScreen } from '../screens/SavedNotesScreen';
import { SavedRecordingsScreen } from '../screens/SavedRecordingsScreen';

// Bottom tab navigator wired at app's main level
const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();
const IdeasStack = createNativeStackNavigator<IdeasStackParamList>();

const IdeasStackScreen = () => {
  return (
    <IdeasStack.Navigator screenOptions={{ headerShown: false }}>
      <IdeasStack.Screen name="IdeasTabs" component={IdeasListScreen} />
      <IdeasStack.Screen
        name="SavedNotes"
        component={SavedNotesScreen}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#544CD8', height: 56 },
          headerTintColor: '#FFFFFF',
          headerTitle: 'SAVED NOTES',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => navigation.goBack()} style={{ paddingHorizontal: 4 }}>
              <Feather name="chevron-left" size={20} color="#FFFFFF" />
            </Pressable>
          ),
        })}
      />
      <IdeasStack.Screen
        name="SavedRecordings"
        component={SavedRecordingsScreen}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#544CD8', height: 56 },
          headerTintColor: '#FFFFFF',
          headerTitle: 'SAVED RECORDINGS',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => navigation.goBack()} style={{ paddingHorizontal: 4 }}>
              <Feather name="chevron-left" size={20} color="#FFFFFF" />
            </Pressable>
          ),
        })}
      />
      <IdeasStack.Screen
        name="IdeaDetail"
        component={IdeaDetailScreen}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#544CD8', height: 56 },
          headerTintColor: '#FFFFFF',
          headerTitle: 'IDEA DETAILS',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => navigation.goBack()}
              style={{ paddingHorizontal: 4 }}
            >
              <Feather name="chevron-left" size={20} color="#FFFFFF" />
            </Pressable>
          ),
        })}
      />
      <IdeasStack.Screen
        name="NoteIdea"
        component={WriteIdeaScreen}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#544CD8', height: 56 },
          headerTintColor: '#FFFFFF',
          headerTitle: 'NOTE IDEA',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => navigation.goBack()}
              style={{ paddingHorizontal: 4 }}
            >
              <Feather name="chevron-left" size={20} color="#FFFFFF" />
            </Pressable>
          ),
        })}
      />
      <IdeasStack.Screen
        name="RecordIdea"
        component={RecordVoiceScreen}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#544CD8', height: 56 },
          headerTintColor: '#FFFFFF',
          headerTitle: 'VOICE NOTE',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => navigation.goBack()}
              style={{ paddingHorizontal: 4 }}
            >
              <Feather name="chevron-left" size={20} color="#FFFFFF" />
            </Pressable>
          ),
        })}
      />
    </IdeasStack.Navigator>
  );
};

const HEADER_TITLE_STYLE = {
  fontSize: 17,
  fontWeight: '600' as const,
  letterSpacing: 0.5,
  lineHeight: 17,
  textTransform: 'uppercase' as const,
  color: '#FFFFFF',
};

// HEADER_TITLE_STYLE preserved from previous configuration

const HomeStackScreen = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={DashboardScreen as any} />
  </HomeStack.Navigator>
);

const SettingsStackScreen = () => (
  <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
    <SettingsStack.Screen
      name="Settings"
      component={SettingsScreen}
      options={({ navigation }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: '#544CD8', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'SETTINGS',
        headerTitleAlign: 'left',
        headerTitleStyle: HEADER_TITLE_STYLE,
        headerLeft: () => (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => navigation.getParent()?.navigate('Home')}
            style={{ paddingHorizontal: 4 }}
          >
            <Feather name="chevron-left" size={20} color="#FFFFFF" />
          </Pressable>
        ),
      })}
    />
  </SettingsStack.Navigator>
);

export const MainTabs = () => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [showIdeasChooser, setShowIdeasChooser] = useState(false);
  const NOTE_ICON = useMemo(() => require('../../assets/icon/note.png'), []);
  const RECORD_ICON = useMemo(() => require('../../assets/icon/podcast.png'), []);

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: 8 + insets.bottom,
          borderTopWidth: 1,
          borderTopColor: theme.colors.borderSubtle,
          backgroundColor: theme.colors.background,
          elevation: 4,
        },
        tabBarIcon: ({ color, size }) => {
          const name =
            route.name === 'Home'
              ? 'home'
              : route.name === 'Ideas'
              ? 'grid'
              : 'settings';
          return <Feather name={name as any} size={size} color={color} />;
        },
      })}
    >
        <Tab.Screen name="Home" component={HomeStackScreen} options={{ title: 'Home' }} />
        <Tab.Screen
          name="Ideas"
          component={IdeasStackScreen}
          options={{
            title: 'Ideas',
          }}
          listeners={{
            // Chooser block is triggered from the center tab
            tabPress: e => {
              e.preventDefault();
              setShowIdeasChooser(true);
            },
          }}
        />
        <Tab.Screen name="Settings" component={SettingsStackScreen} options={{ title: 'Settings' }} />
      </Tab.Navigator>
      <Modal
        visible={showIdeasChooser}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowIdeasChooser(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowIdeasChooser(false)}
          style={styles.modalBackdrop}
        >
          <View style={[styles.sheetContainer, { paddingBottom: Platform.OS === 'android' ? 80 : 40 }]}>
            <View style={styles.handleBar} />
            <View style={styles.sheetButtons}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowIdeasChooser(false);
                  navigation.navigate('MainTabs', { screen: 'Ideas', params: { screen: 'SavedNotes' } });
                }}
                style={styles.sheetButton}
              >
                <Image source={NOTE_ICON} style={{ width: 24, height: 24, marginRight: 10 }} />
                <Text style={styles.sheetButtonLabel}>Saved notes</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setShowIdeasChooser(false);
                  navigation.navigate('MainTabs', { screen: 'Ideas', params: { screen: 'SavedRecordings' } });
                }}
                style={[styles.sheetButton, { marginTop: 12 }]}
              >
                <Image source={RECORD_ICON} style={{ width: 24, height: 24, marginRight: 10 }} />
                <Text style={styles.sheetButtonLabel}>Saved recordings</Text>
              </Pressable>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  // styles retained minimal for new screens
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '70%',
    backgroundColor: '#f3f5ff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
    paddingTop: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginVertical: 12,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    color: '#333',
  },
  sheetButtons: {
    paddingHorizontal: 24,
  },
  sheetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    elevation: 2,
  },
  sheetButtonLabel: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '600',
  },
});
