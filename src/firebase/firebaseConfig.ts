import { initializeApp, getApp, getApps } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';


const firebaseConfig = {
  apiKey: "AIzaSyC1RuBQPsl7J5lLHAyREKEORLvI6jk33QI",
  authDomain: "idea-drift.firebaseapp.com",
  projectId: "idea-drift",
  storageBucket: "idea-drift.firebasestorage.app",
  messagingSenderId: "153403856370",
  appId: "1:153403856370:web:c9f26f0ed243c14f25876b",
  measurementId: "G-F596WEY2TB"
};


export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = (firebaseAuth as any).initializeAuth(app, {
  persistence: (firebaseAuth as any).getReactNativePersistence(AsyncStorage),
});
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache(),
});
