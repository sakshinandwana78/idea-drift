import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { AppStateProvider } from './src/state/AppState';
import { WriteIdeaScreen } from './src/screens/WriteIdeaScreen';
import { RecordVoiceScreen } from './src/screens/RecordVoiceScreen';
import { AttachScreenshotScreen } from './src/screens/AttachScreenshotScreen';
import { CaptureMethodScreen } from './src/screens/CaptureMethodScreen';
import { MainTabs } from './src/navigation/MainTabs';
import { AppSplashScreen } from './src/screens/AppSplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignupScreen } from './src/screens/SignupScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import type { RootStackParamList } from './src/navigation/types';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthStackParamList } from './src/navigation/types';
import Toast from 'react-native-toast-message';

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
        if (active) setTimeout(() => setBootLoading(false), 6000);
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
            initialRouteName={user || isStoredLoggedIn ? 'MainTabs' : 'AuthStack'}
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
            <Stack.Screen
              name="AuthStack"
              component={AuthStackScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="CaptureMethod"
              component={CaptureMethodScreen}
              options={{ title: 'CAPTURE IDEA', headerTitleStyle: { fontWeight: '700' } }}
            />
          </Stack.Navigator>
        )}
      </NavigationContainer>
      <Toast />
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
