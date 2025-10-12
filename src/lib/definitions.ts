import { Timestamp } from "firebase/firestore";
import { z } from 'zod';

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

export type CbtThread = {
    id: string;
    userId: string;
    title: string;
    createdAt: string | Timestamp;
    updatedAt: string | Timestamp;
}

export type CbtMessage = {
    id: string;
    role: 'user' | 'model';
    content: string;
    createdAt: string | Timestamp;
}

export type Settings = {
    id: string;
    emergencyContact?: {
        name: string;
        phone: string;
        relationship: string;
    }
}


// Genkit/Zod Schemas for mood analysis
export const MoodInputSchema = z.object({ content: z.string().describe('The text content of the diary entry.') });
export type MoodInput = z.infer<typeof MoodInputSchema>;

export const MoodOutputSchema = z.number().min(1).max(10).describe('A mood score from 1 (most negative) to 10 (most positive).');
export type MoodOutput = z.infer<typeof MoodOutputSchema>;
