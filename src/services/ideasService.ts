import { app, db, auth } from '../firebase/firebaseConfig';
import { collection, doc, onSnapshot, orderBy, query, setDoc, getDoc, addDoc, deleteDoc, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export type Idea = {
  id: string;
  text?: string;
  audioUrl?: string;
  imageUrl?: string;
  imageUrls?: string[];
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
        audioUrl: data.audioUrl ? String(data.audioUrl) : undefined,
        imageUrl: urls?.[0],
        imageUrls: urls,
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
    createdAt: Number(data.createdAt ?? Date.now()),
    userId: uid,
  };
};

// Notes: subscribe to current user's notes
export const listenNotes = (uid: string, onData: (notes: { id: string; text: string; imageUris?: string[]; createdAt: number }[]) => void) => {
  const colRef = collection(db, 'notes');
  const q = query(colRef, where('userId', '==', uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: { id: string; text: string; imageUris?: string[]; createdAt: number }[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          text: String(data.text ?? ''),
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

// Create a note idea document
export const createNoteIdea = async (uid: string, text: string, imageUris: string[]): Promise<string> => {
  const colRef = collection(db, 'notes');
  const storage = getStorage(app);
  const refDoc = doc(colRef);
  const trimmedText = String(text ?? '').trim();
  let uploadedImageUrls: string[] = [];
  const inputUris = Array.isArray(imageUris) ? imageUris.map(String) : [];
  console.log('Images count:', inputUris.length);
  console.log('UID:', uid);
  const ts = Date.now();
  if (inputUris.length > 0) {
    console.log('📤 Starting image uploads...');
  }

  if (inputUris.length > 0) {
    for (let i = 0; i < inputUris.length; i++) {
      const uri = inputUris[i];
      if (!uri) continue;
      try {
        console.log(`Uploading image ${i}: ${uri}`);
        const imageRef = ref(storage, `users/${uid}/notes/${ts}/image-${i}.jpg`);
        const resp = await fetch(uri);
        const blob = await resp.blob();
        await uploadBytes(imageRef, blob);
        const url = await getDownloadURL(imageRef);
        uploadedImageUrls.push(url);
        console.log(`✅ Image ${i} uploaded: ${url}`);
      } catch (e: any) {
        console.log(`❌ Image ${i} failed: ${e?.message || String(e)}`);
        // Continue with other images; no crash
      }
    }
  }

  const payload = {
    userId: uid,
    text: trimmedText,
    imageUris: uploadedImageUrls,
    createdAt: ts,
  };
  try {
    await setDoc(refDoc, payload);
    console.log('createNoteIdea', { id: refDoc.id, payload });
    return refDoc.id;
  } catch (e) {
    console.error('createNoteIdea error', e);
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
