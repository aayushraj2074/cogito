'use server';
/**
 * @fileOverview A Genkit flow to analyze the mood of a text entry.
 *
 * - calculateMood - A function that takes text and returns a mood score from 1-10.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MoodInputSchema, MoodOutputSchema, type MoodInput, type MoodOutput } from '@/lib/definitions';


export async function calculateMood(input: MoodInput): Promise<MoodOutput> {
    try {
        const result = await moodFlow(input);
        return result.mood;
    } catch (e) {
        console.error("Mood analysis flow failed, defaulting to 5:", e);
        return 5;
    }
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    outputSchema: z.object({ mood: z.number().min(1).max(10) })
  },
  async (entryText) => {
    
    const llmResponse = await ai.generate({
        prompt: `Analyze the sentiment of the following diary entry and rate the mood on a scale of 1 to 10, where 1 is extremely negative, 5 is neutral, and 10 is extremely positive.

        Diary Entry:
        "${entryText}"
        `,
        model: 'googleai/gemini-2.5-flash',
        output: {
            schema: z.object({ mood: z.number().min(1).max(10).describe("The mood score from 1 to 10.") })
        }
    });

    return llmResponse.output() ?? { mood: 5 };
  }
);
