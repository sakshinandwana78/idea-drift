import { auth } from '../firebase/firebaseConfig';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  UserCredential,
} from 'firebase/auth';

export type SignupExtraData = {
  username?: string;
  mobileNumber?: string;
};

export const signUpWithEmail = async (
  email: string,
  password: string,
  extraData?: SignupExtraData
): Promise<UserCredential> => {
  if (!email?.trim() || !password?.trim()) {
    throw new Error('Email and password are required');
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  // Optional: store extraData (username, mobileNumber) in Firestore or user metadata
  return cred;
};

export const signInWithEmail = async (email: string, password: string): Promise<UserCredential> => {
  if (!email?.trim() || !password?.trim()) {
    throw new Error('Email and password are required');
  }
  return await signInWithEmailAndPassword(auth, email.trim(), password);
};

export const sendPasswordReset = async (email: string): Promise<void> => {
  if (!email?.trim()) {
    throw new Error('Email is required');
  }
  await sendPasswordResetEmail(auth, email.trim());
};

