import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Switch, Pressable, Alert, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import LogoutModal from '../components/LogoutModal';

export const SettingsScreen = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [storedLoggedIn, setStoredLoggedIn] = useState<boolean>(false);
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);

  useEffect(() => {
    // Read persisted auth flag so the screen can reflect authenticated state
    AsyncStorage.getItem('auth_token').then(token => setStoredLoggedIn(Boolean(token)));
  }, []);

  const isAuthenticated = Boolean(user) || storedLoggedIn;

  // Derive username from auth state: prefer displayName, then email username, else Guest
  const username = useMemo(() => {
    if (user?.displayName) return user.displayName;
    const email = user?.email ?? '';
    if (email) {
      const at = email.indexOf('@');
      return at > 0 ? email.slice(0, at) : email;
    }
    return 'Guest';
  }, [user]);

  const handleLogoutPress = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    await logout();
    await AsyncStorage.removeItem('auth_token');
    const root = navigation.getParent()?.getParent();
    root?.reset({
      index: 0,
      routes: [{ name: 'AuthStack' }],
    });
    setShowLogoutModal(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header: avatar + username horizontally */}
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.primarySoft }]}>
          <Feather name="user" size={24} color={theme.colors.primary} />
        </View>
        <View style={styles.usernameWrap}>
          <Text style={[styles.usernameText, { color: theme.colors.textPrimary }]}>{isAuthenticated ? username : 'Guest'}</Text>
          {!isAuthenticated && (
            <Text style={[styles.subLabel, { color: theme.colors.textSecondary }]}>Not logged in</Text>
          )}
        </View>
      </View>

      {/* Vertical options list */}
      <View style={[styles.optionsList, { backgroundColor: theme.colors.card, borderColor: theme.colors.borderSubtle }]}>
        <View style={styles.optionRow}>
          <Text style={[styles.optionLabel, { color: theme.colors.textPrimary }]}>Dark mode</Text>
          <Switch
            value={Boolean(isDark)}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.colors.borderSubtle, true: theme.colors.primarySoft }}
            thumbColor={theme.colors.primary}
          />
        </View>

        <View style={styles.separator} />

        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.optionRow, !isAuthenticated && styles.optionRowDisabled]}
          onPress={isAuthenticated ? handleLogoutPress : () => Alert.alert('Not logged in', 'Please login to use logout.')}
        >
          <View style={styles.optionLeft}>
            <Ionicons name="log-out-outline" size={20} color={isAuthenticated ? theme.colors.textPrimary : theme.colors.textSecondary} />
            <Text
              style={[
                styles.optionLabel,
                { marginLeft: 8 },
                { color: isAuthenticated ? theme.colors.textPrimary : theme.colors.textSecondary },
              ]}
            >
              Logout
            </Text>
          </View>
        </TouchableOpacity>
      </View>
      <LogoutModal
        visible={showLogoutModal}
        onCancel={() => setShowLogoutModal(false)}
        onLogout={confirmLogout}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  usernameWrap: { flex: 1 },
  usernameText: { fontSize: 20, fontWeight: '700' },
  subLabel: { fontSize: 13, fontWeight: '600' },
  optionsList: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderRadius: 12,
  },
  optionRowDisabled: {
    opacity: 0.6,
  },
  optionLabel: { fontSize: 16, fontWeight: '600' },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E0E0F0',
    marginHorizontal: 10,
  },
  optionLeft: { flexDirection: 'row', alignItems: 'center' },
});
