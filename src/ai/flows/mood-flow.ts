'use server';
/**
 * @fileOverview A Genkit flow to analyze the mood of a text entry.
 *
 * - calculateMood - A function that takes text and returns a mood score from 1-10.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { MoodInputSchema, MoodOutputSchema, type MoodInput, type MoodOutput } from '@/lib/definitions';


export async function calculateMood(input: MoodInput): Promise<MoodOutput> {
    const result = await moodFlow(input);
    // Ensure we always return a number, defaulting to 5 if the flow returns null/undefined.
    return result ?? 5;
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    outputSchema: MoodOutputSchema.nullable(), // Allow nulls at the flow level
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
    
    try {
      const { output } = await moodPrompt(entryText);
      return output;
    } catch (e) {
      console.error("Error in mood prompt, defaulting to neutral.", e);
      return 5;
    }
  }
);
