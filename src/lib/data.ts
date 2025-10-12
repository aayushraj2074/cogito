import {
  collection,
  doc,
  getDocs,
  getDoc,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  Firestore,
} from 'firebase/firestore';
import type { Entry, User, CbtMessage, CbtThread } from './definitions';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import {
  addDocumentNonBlocking,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking,
  updateDocumentNonBlocking
} from '@/firebase/non-blocking-updates';


// --- Entry Functions ---
export const getEntries = async (db: Firestore, userId: string): Promise<Entry[]> => {
  const entriesRef = collection(db, 'users', userId, 'entries');
  const q = query(entriesRef, orderBy('createdAt', 'desc'));
  
  try {
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Entry));
  } catch (error) {
    console.error("Error getting entries: ", error);
    return [];
  }
};

export const getEntry = async (db: Firestore, userId: string, entryId: string): Promise<Entry | null> => {
  const entryRef = doc(db, 'users', userId, 'entries', entryId);
  try {
    const docSnap = await getDoc(entryRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Entry;
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error getting entry: ", error);
    return null;
  }
};

export const createEntry = (db: Firestore, userId: string, entryData: Partial<Omit<Entry, 'id' | 'createdAt' | 'updatedAt' | 'userId'>>) => {
  const entriesRef = collection(db, 'users', userId, 'entries');
  const payload = {
    ...entryData,
    userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  // Using addDoc directly because we need the returned reference
  return addDoc(entriesRef, payload);
};

export const updateEntry = (db: Firestore, userId: string, entryId: string, updates: Partial<Omit<Entry, 'id' | 'userId'>>) => {
  const entryRef = doc(db, 'users', userId, 'entries', entryId);
  
  // Filter out undefined values to prevent Firestore errors
  const payload: { [key: string]: any } = {};
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      payload[key] = value;
    }
  }
  
  payload.updatedAt = serverTimestamp();

  // Using updateDoc directly
  return updateDoc(entryRef, payload);
};

export const deleteEntry = (db: Firestore, userId: string, entryId: string) => {
  const entryRef = doc(db, 'users', userId, 'entries', entryId);
  deleteDocumentNonBlocking(entryRef);
};


// --- CBT Chat Functions ---
export const createCbtThread = async (db: Firestore, userId: string, title: string) => {
    const threadsRef = collection(db, 'users', userId, 'cbtThreads');
    const payload: Omit<CbtThread, 'id'> = {
        userId,
        title: title.substring(0, 50), // Truncate title
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    return addDoc(threadsRef, payload);
};

export const addMessageToThread = async (
    db: Firestore,
    userId: string,
    threadId: string,
    message: Omit<CbtMessage, 'id' | 'createdAt'>
) => {
    const messagesRef = collection(db, 'users', userId, 'cbtThreads', threadId, 'messages');
    const threadRef = doc(db, 'users', userId, 'cbtThreads', threadId);

    const messagePayload = {
        ...message,
        createdAt: serverTimestamp(),
    };

    // This can be done in parallel with a batched write, but sequential is simpler
    await addDoc(messagesRef, messagePayload);
    await updateDoc(threadRef, { updatedAt: serverTimestamp() });
};
