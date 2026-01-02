import { db } from '../firebase/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';

export type UserProfile = {
  email: string;
  username?: string;
  mobileNumber?: string;
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  if (!uid) return null;
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return null;
  }
  const data = snap.data() as Partial<UserProfile>;
  return {
    email: String(data.email ?? ''),
    username: data.username ? String(data.username) : undefined,
    mobileNumber: data.mobileNumber ? String(data.mobileNumber) : undefined,
  };
};

