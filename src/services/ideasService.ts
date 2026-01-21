import { app, db, auth } from '../firebase/firebaseConfig';
import { collection, doc, onSnapshot, orderBy, query, setDoc, getDoc, addDoc, deleteDoc, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export type Idea = {
  id: string;
  text?: string;
  title?: string;
  description?: string;
  category?: string;
  priority?: 'low' | 'med' | 'high';
  progress?: number;
  favorite?: boolean;
  isFavorite?: boolean;
  isDraft?: boolean;
  completed?: boolean;
  updatedAt?: number;
  completedAt?: number;
  audioUrl?: string;
  imageUrl?: string;
  imageUrls?: string[];
  searchIndex?: string;
  createdAt: number;
  userId: string;
};

export const listenUserIdeas = (uid: string, onData: (ideas: Idea[]) => void) => {
  const col = collection(db, 'users', uid, 'ideas');
  const q = query(col, orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const list: Idea[] = [];
    snap.forEach((d) => {
      const data = d.data() as Partial<Idea>;
      const urls = Array.isArray((data as any).imageUrls)
        ? ((data as any).imageUrls as string[]).map(String)
        : data.imageUrl
        ? [String(data.imageUrl)]
        : undefined;
      list.push({
        id: d.id,
        text: data.text ? String(data.text) : undefined,
        title: data.title ? String(data.title) : undefined,
        description: data.description ? String(data.description) : undefined,
        category: data.category ? String(data.category) : undefined,
        priority: data.priority === 'high' || data.priority === 'med' || data.priority === 'low' ? data.priority : undefined,
        progress: typeof (data as any).progress === 'number' ? Number((data as any).progress) : undefined,
        favorite: typeof (data as any).favorite === 'boolean' ? Boolean((data as any).favorite) : undefined,
        isFavorite: typeof (data as any).isFavorite === 'boolean' ? Boolean((data as any).isFavorite) : undefined,
        isDraft: typeof (data as any).isDraft === 'boolean' ? Boolean((data as any).isDraft) : undefined,
        completed: Boolean((data as any).completed),
        updatedAt: typeof (data as any).updatedAt === 'number' ? Number((data as any).updatedAt) : undefined,
        completedAt: typeof (data as any).completedAt === 'number' ? Number((data as any).completedAt) : undefined,
        audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
        imageUrl: urls?.[0],
        imageUrls: urls,
        searchIndex: typeof (data as any).searchIndex === 'string' ? String((data as any).searchIndex) : undefined,
        createdAt: Number(data.createdAt ?? Date.now()),
        userId: uid,
      });
    });
    onData(list);
  });
};

export const listenUserFavorites = (uid: string, onData: (ideas: Idea[]) => void) => {
  const col = collection(db, 'users', uid, 'ideas');
  const q = query(col, where('isFavorite', '==', true), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const list: Idea[] = [];
    snap.forEach((d) => {
      const data = d.data() as Partial<Idea>;
      const urls = Array.isArray((data as any).imageUrls)
        ? ((data as any).imageUrls as string[]).map(String)
        : data.imageUrl
        ? [String(data.imageUrl)]
        : undefined;
      list.push({
        id: d.id,
        text: data.text ? String(data.text) : undefined,
        title: data.title ? String(data.title) : undefined,
        description: data.description ? String(data.description) : undefined,
        category: data.category ? String(data.category) : undefined,
        priority: data.priority === 'high' || data.priority === 'med' || data.priority === 'low' ? data.priority : undefined,
        progress: typeof (data as any).progress === 'number' ? Number((data as any).progress) : undefined,
        favorite: typeof (data as any).favorite === 'boolean' ? Boolean((data as any).favorite) : undefined,
        isFavorite: typeof (data as any).isFavorite === 'boolean' ? Boolean((data as any).isFavorite) : undefined,
        completed: Boolean((data as any).completed),
        updatedAt: typeof (data as any).updatedAt === 'number' ? Number((data as any).updatedAt) : undefined,
        completedAt: typeof (data as any).completedAt === 'number' ? Number((data as any).completedAt) : undefined,

        audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
        imageUrl: urls?.[0],
        imageUrls: urls,
        searchIndex: typeof (data as any).searchIndex === 'string' ? String((data as any).searchIndex) : undefined,
        createdAt: Number(data.createdAt ?? Date.now()),
        userId: uid,
      });
    });
    onData(list);
  });
};

export const listenUserDrafts = (uid: string, onData: (ideas: Idea[]) => void) => {
  const col = collection(db, 'users', uid, 'ideas');
  const q = query(col, where('isDraft', '==', true), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const list: Idea[] = [];
    snap.forEach((d) => {
      const data = d.data() as Partial<Idea>;
      const urls = Array.isArray((data as any).imageUrls)
        ? ((data as any).imageUrls as string[]).map(String)
        : data.imageUrl
        ? [String(data.imageUrl)]
        : undefined;
      list.push({
        id: d.id,
        text: data.text ? String(data.text) : undefined,
        title: data.title ? String(data.title) : undefined,
        description: data.description ? String(data.description) : undefined,
        category: data.category ? String(data.category) : undefined,
        priority: data.priority === 'high' || data.priority === 'med' || data.priority === 'low' ? data.priority : undefined,
        progress: typeof (data as any).progress === 'number' ? Number((data as any).progress) : undefined,
        favorite: typeof (data as any).favorite === 'boolean' ? Boolean((data as any).favorite) : undefined,
        isFavorite: typeof (data as any).isFavorite === 'boolean' ? Boolean((data as any).isFavorite) : undefined,
        isDraft: true,
        completed: Boolean((data as any).completed),
        updatedAt: typeof (data as any).updatedAt === 'number' ? Number((data as any).updatedAt) : undefined,
        completedAt: typeof (data as any).completedAt === 'number' ? Number((data as any).completedAt) : undefined,

        audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
        imageUrl: urls?.[0],
        imageUrls: urls,
        searchIndex: typeof (data as any).searchIndex === 'string' ? String((data as any).searchIndex) : undefined,
        createdAt: Number(data.createdAt ?? Date.now()),
        userId: uid,
      });
    });
    onData(list);
  });
};

export const listenUserCompleted = (uid: string, onData: (ideas: Idea[]) => void) => {
  const col = collection(db, 'users', uid, 'ideas');
  const q = query(col, where('completed', '==', true), orderBy('updatedAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const list: Idea[] = [];
    snap.forEach((d) => {
      const data = d.data() as Partial<Idea>;
      const urls = Array.isArray((data as any).imageUrls)
        ? ((data as any).imageUrls as string[]).map(String)
        : data.imageUrl
        ? [String(data.imageUrl)]
        : undefined;
      list.push({
        id: d.id,
        text: data.text ? String(data.text) : undefined,
        title: data.title ? String(data.title) : undefined,
        description: data.description ? String(data.description) : undefined,
        category: data.category ? String(data.category) : undefined,
        priority: data.priority === 'high' || data.priority === 'med' || data.priority === 'low' ? data.priority : undefined,
        progress: typeof (data as any).progress === 'number' ? Number((data as any).progress) : undefined,
        favorite: typeof (data as any).favorite === 'boolean' ? Boolean((data as any).favorite) : undefined,
        isFavorite: typeof (data as any).isFavorite === 'boolean' ? Boolean((data as any).isFavorite) : undefined,
        isDraft: typeof (data as any).isDraft === 'boolean' ? Boolean((data as any).isDraft) : undefined,
        completed: true,
        updatedAt: typeof (data as any).updatedAt === 'number' ? Number((data as any).updatedAt) : undefined,
        completedAt: typeof (data as any).completedAt === 'number' ? Number((data as any).completedAt) : undefined,
        audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
        imageUrl: urls?.[0],
        imageUrls: urls,
        searchIndex: typeof (data as any).searchIndex === 'string' ? String((data as any).searchIndex) : undefined,
        createdAt: Number(data.createdAt ?? Date.now()),
        userId: uid,
      });
    });
    onData(list);
  });
};

export const createIdea = async (
  uid: string,
  input: { text?: string; audioUri?: string; imageUri?: string; imageUris?: string[] }
) => {
  const storage = getStorage(app);
  const ideasCol = collection(db, 'users', uid, 'ideas');
  const refDoc = doc(ideasCol);
  let audioUrl: string | undefined;
  let imageUrl: string | undefined;
  let imageUrls: string[] | undefined;

  if (input.audioUri) {
    const audioRef = ref(storage, `users/${uid}/ideas/${refDoc.id}/audio.m4a`);
    const audioResp = await fetch(input.audioUri);
    const audioBlob = await audioResp.blob();
    await uploadBytes(audioRef, audioBlob);
    audioUrl = await getDownloadURL(audioRef);
  }

  // Handle multiple images if provided; fallback to single
  if (Array.isArray(input.imageUris) && input.imageUris.length > 0) {
    imageUrls = [];
    for (let i = 0; i < input.imageUris.length; i++) {
      const uri = input.imageUris[i];
      if (!uri) continue;
      const imageRef = ref(storage, `users/${uid}/ideas/${refDoc.id}/image-${i}.jpg`);
      const imageResp = await fetch(uri);
      const imageBlob = await imageResp.blob();
      await uploadBytes(imageRef, imageBlob);
      const url = await getDownloadURL(imageRef);
      imageUrls.push(url);
    }
    imageUrl = imageUrls[0];
  } else if (input.imageUri) {
    const imageRef = ref(storage, `users/${uid}/ideas/${refDoc.id}/image.jpg`);
    const imageResp = await fetch(input.imageUri);
    const imageBlob = await imageResp.blob();
    await uploadBytes(imageRef, imageBlob);
    imageUrl = await getDownloadURL(imageRef);
    imageUrls = imageUrl ? [imageUrl] : undefined;
  }

  const payload: Omit<Idea, 'id'> = {
    text: input.text?.trim() || undefined,
    audioUrl,
    imageUrl,
    imageUrls,
    createdAt: Date.now(),
    userId: uid,
  };
  await setDoc(refDoc, payload);
  return refDoc.id;
};

export const getIdea = async (uid: string, id: string): Promise<Idea | null> => {
  const d = await getDoc(doc(db, 'users', uid, 'ideas', id));
  if (!d.exists()) return null;
  const data = d.data() as Partial<Idea>;
  const urls = Array.isArray((data as any).imageUrls)
    ? ((data as any).imageUrls as string[]).map(String)
    : data.imageUrl
    ? [String(data.imageUrl)]
    : undefined;
  return {
    id: d.id,
    text: data.text ? String(data.text) : undefined,
    audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
    imageUrl: urls?.[0],
    imageUrls: urls,
    completedAt: typeof (data as any).completedAt === 'number' ? Number((data as any).completedAt) : undefined,
    createdAt: Number(data.createdAt ?? Date.now()),
    userId: uid,
  };
};

// Notes: subscribe to current user's notes
export const listenNotes = (
  uid: string,
  onData: (notes: { id: string; text: string; title?: string; tags?: string[]; priority?: 'low' | 'medium' | 'high'; captureDate?: number; imageUris?: string[]; createdAt: number }[]) => void
) => {
  const colRef = collection(db, 'notes');
  const q = query(colRef, where('userId', '==', uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: { id: string; text: string; title?: string; tags?: string[]; priority?: 'low' | 'medium' | 'high'; captureDate?: number; imageUris?: string[]; createdAt: number }[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          text: String(data.text ?? ''),
          title: typeof data.title === 'string' ? String(data.title) : undefined,
          tags: Array.isArray(data.tags) ? (data.tags as any[]).map(String) : undefined,
          priority: data.priority === 'low' || data.priority === 'medium' || data.priority === 'high' ? data.priority : undefined,
          captureDate: typeof data.captureDate === 'number' ? Number(data.captureDate) : undefined,
          imageUris: Array.isArray(data.imageUris) ? data.imageUris.map(String) : [],
          createdAt: Number(data.createdAt ?? Date.now()),
        });
      });
      onData(list);
    },
    (err) => {
      console.error('listenNotes error', err);
    }
  );
};

export const createNoteIdea = async (
  uid: string,
  input: {
    text: string;
    title?: string;
    tags?: string[];
    priority?: 'low' | 'medium' | 'high';
    captureDate?: number;
    imageUris?: string[];
  }
): Promise<string> => {
  const colRef = collection(db, 'notes');
  const storage = getStorage(app);
  const refDoc = doc(colRef);
  const trimmedText = String(input.text ?? '').trim();
  const trimmedTitle = typeof input.title === 'string' ? String(input.title).trim() : undefined;
  let uploadedImageUrls: string[] = [];
  const inputUris = Array.isArray(input.imageUris) ? input.imageUris.map(String) : [];
  const ts = Date.now();
  if (inputUris.length > 0) {
    for (let i = 0; i < inputUris.length; i++) {
      const uri = inputUris[i];
      if (!uri) continue;
      const imageRef = ref(storage, `users/${uid}/notes/${ts}/image-${i}.jpg`);
      const resp = await fetch(uri);
      const blob = await resp.blob();
      await uploadBytes(imageRef, blob);
      const url = await getDownloadURL(imageRef);
      uploadedImageUrls.push(url);
    }
  }

  const notePayload = {
    userId: uid,
    text: trimmedText,
    title: trimmedTitle,
    tags: Array.isArray(input.tags) ? input.tags.map(String) : [],
    priority: input.priority === 'low' || input.priority === 'medium' || input.priority === 'high' ? input.priority : undefined,
    captureDate: typeof input.captureDate === 'number' ? input.captureDate : undefined,
    imageUris: uploadedImageUrls,
    createdAt: ts,
  };
  try {
    await setDoc(refDoc, notePayload);
    return refDoc.id;
  } catch (e) {
    throw e;
  }
};

export const deleteNoteIdea = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'notes', id));
  } catch (e) {
    console.error('deleteNoteIdea error', e);
    throw e;
  }
};

// Voice ideas: subscribe to current user's recordings
export const listenVoiceIdeas = (uid: string, onData: (items: { id: string; audioUrl: string; durationMs?: number; createdAt: number }[]) => void) => {
  const colRef = collection(db, 'voiceIdeas');
  const q = query(colRef, where('userId', '==', uid), orderBy('createdAt', 'desc'));
  console.log('🔥 listenVoiceIdeas query - UID:', uid);
  return onSnapshot(
    q,
    (snap) => {
      console.log('Voice docs:', snap.docs.length);
      const list: { id: string; audioUrl: string; durationMs?: number; createdAt: number }[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        const createdRaw = (data as any).createdAt;
        const createdAtMs =
          createdRaw instanceof Timestamp
            ? createdRaw.toMillis()
            : typeof createdRaw === 'object' && createdRaw && typeof createdRaw.toMillis === 'function'
            ? createdRaw.toMillis()
            : Number(createdRaw ?? Date.now());
        list.push({
          id: d.id,
          audioUrl: String(data.audioUrl ?? ''),
          durationMs: typeof data.durationMs === 'number' ? data.durationMs : undefined,
          createdAt: createdAtMs,
        });
      });
      onData(list);
    },
    (err) => {
      console.error('listenVoiceIdeas error', err);
    }
  );
};

// Create a voice idea document
export const createVoiceIdea = async (uid: string, audioUri: string, durationMs?: number): Promise<string> => {
  const colRef = collection(db, 'voiceIdeas');
  // COMMENT OUT storage.upload() temporarily
  // const storage = getStorage(app);
  // const tmpRefDoc = doc(colRef);
  // if (audioUri) {
  //   const audioRef = ref(storage, `users/${uid}/voiceIdeas/${tmpRefDoc.id}/audio.m4a`);
  //   const resp = await fetch(audioUri);
  //   const blob = await resp.blob();
  //   await uploadBytes(audioRef, blob);
  //   const uploadedAudioUrl = await getDownloadURL(audioRef);
  // }

  const payload = {
    userId: uid,
    audioUrl: '',
    durationMs: typeof durationMs === 'number' ? durationMs : 5000,
    createdAt: serverTimestamp(),
  };
  console.log('🔥 createVoiceIdea START - UID:', auth.currentUser?.uid);
  console.log('Payload:', JSON.stringify(payload, null, 2));
  try {
    const docRef = await addDoc(colRef, payload);
    console.log('createVoiceIdea added', { id: docRef.id });
    return docRef.id;
  } catch (e) {
    console.error('createVoiceIdea error', e);
    throw e;
  }
};

export const deleteVoiceIdea = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'voiceIdeas', id));
  } catch (e) {
    console.error('deleteVoiceIdea error', e);
    throw e;
  }
};

// Idea CRUD helpers for users/{uid}/ideas
export const updateIdea = async (
  uid: string,
  id: string,
  patch: Partial<Pick<Idea, 'title' | 'description' | 'category' | 'priority' | 'progress' | 'favorite' | 'isFavorite' | 'completed' | 'text' | 'audioUrl' | 'imageUrl' | 'imageUrls' | 'searchIndex'>>
) => {
  const refDoc = doc(db, 'users', uid, 'ideas', id);
  const payload = {
    ...patch,
    updatedAt: Date.now(),
  };
  await setDoc(refDoc, payload as any, { merge: true });
};

export const deleteIdea = async (uid: string, id: string) => {
  await deleteDoc(doc(db, 'users', uid, 'ideas', id));
};

export const setFavorite = async (uid: string, id: string, favorite: boolean) => {
  await updateIdea(uid, id, { favorite, isFavorite: favorite });
};

export const setProgress = async (uid: string, id: string, progress: number) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  await updateIdea(uid, id, { progress: clamped });
};

export const setCompleted = async (uid: string, id: string, completed: boolean) => {
  const patch: Partial<Idea> = { completed };
  if (completed) patch.progress = 100;
  patch.isDraft = !completed;
  patch.completedAt = completed ? Date.now() : undefined;
  await updateIdea(uid, id, patch);
};

export const duplicateIdea = async (uid: string, id: string): Promise<string | null> => {
  const src = await getIdea(uid, id);
  if (!src) return null;
  const ideasCol = collection(db, 'users', uid, 'ideas');
  const refDoc = doc(ideasCol);
  const now = Date.now();
  const payload: Omit<Idea, 'id'> = {
    text: src.text,
    title: src.title ? `Copy • ${src.title}` : undefined,
    description: src.description,
    category: src.category,
    priority: src.priority,
    progress: typeof src.progress === 'number' ? src.progress : 0,
    favorite: false,
    isDraft: true,
    completed: false,
    updatedAt: now,
    audioUrl: src.audioUrl,
    imageUrl: src.imageUrl,
    imageUrls: Array.isArray(src.imageUrls) ? [...src.imageUrls] : undefined,
    createdAt: now,
    userId: uid,
  };
  await setDoc(refDoc, payload as any);
  return refDoc.id;
};
