import type { User, Entry } from './definitions';

// In-memory store
let users: User[] = [];
let entries: Entry[] = [];

// --- User Functions ---
export const findUserByEmail = async (email: string): Promise<User | undefined> => {
  return users.find(user => user.email === email);
};

export const findUserById = async (id: string): Promise<User | undefined> => {
    return users.find(user => user.id === id);
};

export const createUser = async (userData: Omit<User, 'id'>): Promise<User> => {
  const newUser: User = { id: Date.now().toString(), ...userData };
  users.push(newUser);
  return newUser;
};

// --- Entry Functions ---
export const findEntriesByUserId = async (userId: string): Promise<Entry[]> => {
  return entries.filter(entry => entry.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const findEntryById = async (id: string): Promise<Entry | undefined> => {
  return entries.find(entry => entry.id === id);
};

export const createEntry = async (entryData: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry> => {
  const now = new Date().toISOString();
  const newEntry: Entry = {
    id: Date.now().toString(),
    ...entryData,
    createdAt: now,
    updatedAt: now,
  };
  entries.push(newEntry);
  return newEntry;
};

export const updateEntry = async (id: string, updates: Partial<Omit<Entry, 'id' | 'userId' | 'createdAt'>>): Promise<Entry | undefined> => {
  const entryIndex = entries.findIndex(entry => entry.id === id);
  if (entryIndex === -1) {
    return undefined;
  }
  const updatedEntry = {
    ...entries[entryIndex],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  entries[entryIndex] = updatedEntry;
  return updatedEntry;
};

export const deleteEntry = async (id: string): Promise<boolean> => {
  const initialLength = entries.length;
  entries = entries.filter(entry => entry.id !== id);
  return entries.length < initialLength;
};
