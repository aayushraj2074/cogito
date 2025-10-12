'use server';
/**
 * @fileOverview A Genkit flow to analyze the mood of a text entry.
 *
 * - calculateMood - A function that takes text and returns a mood score from 1-10.
 * - MoodInputSchema - The Zod schema for the input (the text content).
 * - MoodOutputSchema - The Zod schema for the output (the mood score).
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const MoodInputSchema = z.string().describe('The text content of the diary entry.');
export type MoodInput = z.infer<typeof MoodInputSchema>;

export const MoodOutputSchema = z.number().min(1).max(10).describe('A mood score from 1 (most negative) to 10 (most positive).');
export type MoodOutput = z.infer<typeof MoodOutputSchema>;


export async function calculateMood(input: MoodInput): Promise<MoodOutput> {
    return moodFlow(input);
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    outputSchema: MoodOutputSchema,
  },
  async (entryText) => {

    const moodPrompt = ai.definePrompt({
        name: 'moodPrompt',
        input: { schema: z.string() },
        output: { schema: MoodOutputSchema },
        prompt: `Analyze the sentiment of the following diary entry and rate the mood on a scale of 1 to 10, where 1 is extremely negative, 5 is neutral, and 10 is extremely positive. Respond with ONLY a single number representing the score.

        Diary Entry:
        "{{{input}}}"
        `,
    });
    
    const { output } = await moodPrompt(entryText);
    return output!;
  }
);
