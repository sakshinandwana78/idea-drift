import React, { useMemo, useRef, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import type { MainTabParamList } from './types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { AchievedScreen } from '../screens/AchievedScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { CreateIdeaScreen } from '../screens/CreateIdeaScreen';
import { IdeaDetailScreen } from '../screens/IdeaDetailScreen';

// Bottom tab navigator wired at app's main level
const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();
const AchievedStack = createNativeStackNavigator();
const FavoritesStack = createNativeStackNavigator();
// Remove previous Ideas stack; use Drafts standalone screen

const HEADER_TITLE_STYLE = {
  fontSize: 17,
  fontWeight: '600' as const,
  letterSpacing: 0.5,
  lineHeight: 17,
  textTransform: 'none' as const,
  color: '#FFFFFF',
};

// HEADER_TITLE_STYLE preserved from previous configuration

const HomeStackScreen = () => {
  const { theme } = useTheme();
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen name="Home" component={DashboardScreen as any} options={{ headerShown: false }} />
      <HomeStack.Screen
        name="NewIdea"
        component={CreateIdeaScreen as any}
        options={({ navigation }) => ({
          headerShown: true,
          headerStyle: { backgroundColor: '#3d60d5' },
          headerTintColor: '#FFFFFF',
        headerTitle: 'New idea',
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
      <HomeStack.Screen
        name="IdeaDetail"
        component={IdeaDetailScreen as any}
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: '#3d60d5' },
          headerTintColor: '#FFFFFF',
          headerTitle: 'Idea detail',
          headerTitleAlign: 'left',
          headerTitleStyle: HEADER_TITLE_STYLE,
        }}
      />
    </HomeStack.Navigator>
  );
};

const SettingsStackScreen = () => (
  <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
    <SettingsStack.Screen
      name="Settings"
      component={SettingsScreen}
      options={({ navigation }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: '#3d60d5', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'Settings',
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

const AchievedStackScreen = () => (
  <AchievedStack.Navigator screenOptions={{ headerShown: false }}>
    <AchievedStack.Screen
      name="Achieved"
      component={AchievedScreen as any}
      options={({ navigation }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: '#3d60d5', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'Achieved',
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
    <AchievedStack.Screen
      name="IdeaDetail"
      component={IdeaDetailScreen as any}
      options={{
        headerShown: true,
        headerStyle: { backgroundColor: '#3d60d5', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'Idea detail',
        headerTitleAlign: 'left',
        headerTitleStyle: HEADER_TITLE_STYLE,
      }}
    />
  </AchievedStack.Navigator>
);

const FavoritesStackScreen = () => (
  <FavoritesStack.Navigator screenOptions={{ headerShown: false }}>
    <FavoritesStack.Screen
      name="Favorites"
      component={FavoritesScreen as any}
      options={({ navigation }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: '#3d60d5', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'Favorites',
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
    <FavoritesStack.Screen
      name="IdeaDetail"
      component={IdeaDetailScreen as any}
      options={{
        headerShown: true,
        headerStyle: { backgroundColor: '#3d60d5', height: 56 },
        headerTintColor: '#FFFFFF',
        headerTitle: 'Idea detail',
        headerTitleAlign: 'left',
        headerTitleStyle: HEADER_TITLE_STYLE,
      }}
    />
  </FavoritesStack.Navigator>
);

export const MainTabs = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#233dff',
          tabBarInactiveTintColor: '#666',
          tabBarShowLabel: false,
          tabBarStyle: {
            position: 'absolute',
            bottom: 20,
            left: 24,
            right: 24,
            height: 80,
            paddingBottom: 16,
            paddingTop: 12,
            paddingHorizontal: 20,
            backgroundColor: '#f8faff',
            borderRadius: 24,
            elevation: 12,
            zIndex: 1500,
            shadowColor: '#3d60d5',
            shadowOpacity: 0.15,
            shadowRadius: 16,
            shadowOffset: { height: -6, width: 0 },
            overflow: 'visible',
          },
          tabBarItemStyle: {
            alignItems: 'center',
            justifyContent: 'center',
          },
          tabBarIcon: ({ focused }) => {
            const icons: Record<string, any> = {
              Home: focused ? 'home' : 'home-outline',
              Achieved: focused ? 'trophy' : 'trophy-outline',
              Favorites: focused ? 'heart' : 'heart-outline',
              Settings: focused ? 'settings' : 'settings-outline',
            };
            const name = icons[route.name] || 'ellipse-outline';
            const col = focused ? '#3d60d5' : '#8e8e93';
            return (
              <View>
                <Ionicons name={name} size={26} color={col} />
              </View>
            );
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeStackScreen} />
        <Tab.Screen name="Achieved" component={AchievedStackScreen} />
        <Tab.Screen name="Favorites" component={FavoritesStackScreen} />
        <Tab.Screen name="Settings" component={SettingsStackScreen} />
      </Tab.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({
  
});
