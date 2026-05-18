import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { View, Text } from 'react-native';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { AppStateProvider } from './src/state/AppState';
import { MainTabs } from './src/navigation/MainTabs';
import { AppSplashScreen } from './src/screens/AppSplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignupScreen } from './src/screens/SignupScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import type { RootStackParamList } from './src/navigation/types';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { CreateIdeaScreen } from './src/screens/CreateIdeaScreen';
import { IdeaDetailScreen } from './src/screens/IdeaDetailScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { AIResurfaceDetailScreen } from './src/screens/AIResurfaceDetailScreen';
import { ResurfaceIdeaScreen } from './src/screens/ResurfaceIdeaScreen';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthStackParamList } from './src/navigation/types';
import Toast from 'react-native-toast-message';
import { OnboardingScreen } from './src/screens/OnboardingScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();

const AuthStackScreen = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="LoginScreen" component={LoginScreen as any} />
      <AuthStack.Screen name="SignupScreen" component={SignupScreen as any} />
      <AuthStack.Screen name="ForgotPasswordScreen" component={ForgotPasswordScreen as any} />
    </AuthStack.Navigator>
  );
};

const AppContent = () => {
  const { theme, isDark } = useTheme();
  const { user, initializing } = useAuth();
  const [bootLoading, setBootLoading] = React.useState<boolean>(true);
  const [isStoredLoggedIn, setIsStoredLoggedIn] = React.useState<boolean>(false);

  React.useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (active) setIsStoredLoggedIn(Boolean(token));
      } finally {
        if (active) setTimeout(() => setBootLoading(false), 4500);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, []);
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaProvider>
        <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
          {initializing || bootLoading ? (
            <Stack.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: theme.colors.surface },
                headerTitleStyle: { color: theme.colors.textPrimary, fontWeight: '600' },
                headerTintColor: theme.colors.textPrimary,
              }}
            >
              <Stack.Screen name="AppSplashScreen" component={AppSplashScreen} options={{ headerShown: false }} />
            </Stack.Navigator>
          ) : (
            <Stack.Navigator
              initialRouteName="Onboarding"
              key={user || isStoredLoggedIn ? 'app' : 'auth'}
              screenOptions={{
                headerStyle: { backgroundColor: theme.colors.surface },
                headerTitleStyle: { color: theme.colors.textPrimary, fontWeight: '600' },
                headerTintColor: theme.colors.textPrimary,
              }}
            >
              {/*
                Root Cause previously: MainTabs was effectively mounted by default,
                skipping AuthStack for first-time users.
                Fix: Choose initialRouteName based on real auth state (Firebase user OR stored token)
                and remount via key when auth state changes.
              */}
              <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
              <Stack.Screen
                name="AuthStack"
                component={AuthStackScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen name="MainTabs" component={MainTabs as any} options={{ headerShown: false }} />
              <Stack.Screen
                name="NewIdea"
                component={CreateIdeaScreen as any}
                options={{
                  headerShown: true,
                  title: 'New Idea',
                  headerStyle: { backgroundColor: '#233DFF' },
                  headerTintColor: '#FFFFFF',
                  headerTitleStyle: { color: '#FFFFFF', fontWeight: '600' },
                }}
              />
              <Stack.Screen name="IdeaDetail" component={IdeaDetailScreen as any} options={{ headerShown: true, title: 'Idea Details' }} />
              <Stack.Screen name="Favorites" component={FavoritesScreen as any} options={{ headerShown: true, title: 'Favorites' }} />
              <Stack.Screen name="AIResurfaceDetail" component={AIResurfaceDetailScreen as any} options={{ headerShown: true, title: 'AI Idea Enhancer' }} />
              <Stack.Screen name="ResurfaceIdea" component={ResurfaceIdeaScreen as any} options={{ headerShown: true, title: 'Resurface Idea' }} />
            </Stack.Navigator>
          )}
        </NavigationContainer>
      </SafeAreaProvider>
      <Toast
        config={{
          success: ({ text1, text2 }) => (
            <View style={{ backgroundColor: '#10B981', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{text1}</Text>
              {text2 ? <Text style={{ color: '#E6FFF5', marginTop: 4 }}>{text2}</Text> : null}
            </View>
          ),
        }}
      />
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </AppStateProvider>
    </ThemeProvider>
  );
}
