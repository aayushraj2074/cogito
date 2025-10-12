import { Timestamp } from "firebase/firestore";

export type User = {
  id: string;
  email: string;
  createdAt: string | Timestamp;
};

export type Entry = {
  id: string;
  userId: string;
  title: string;
  content: string;
  mood: number; // 1-10
  tags: string[];
  createdAt: string | Timestamp; 
  updatedAt: string | Timestamp;
};
