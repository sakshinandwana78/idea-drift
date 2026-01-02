import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase/firebaseConfig';
import { sendPasswordReset, signInWithEmail, signUpWithEmail } from '../services/authService';

type Extra = { username?: string; mobileNumber?: string };

type AuthContextValue = {
  user: User | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, extra?: Extra) => Promise<void>;
  logout: () => Promise<void>;
  sendResetLink: (email: string) => Promise<void>;
  consumeNotice: () => string | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
    });
    return unsub;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const signup = useCallback(async (email: string, password: string, extra?: Extra) => {
    await signUpWithEmail(email, password, extra);
  }, []);

  const logout = useCallback(async () => {
    setNotice('Logged out successfully.');
    await signOut(auth);
  }, []);

  const sendResetLink = useCallback(async (email: string) => {
    await sendPasswordReset(email);
  }, []);

  const consumeNotice = useCallback((): string | null => {
    const msg = notice;
    if (msg) setNotice(null);
    return msg;
  }, [notice]);
  return (
    <AuthContext.Provider value={{ user, initializing, login, signup, logout, sendResetLink, consumeNotice }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
