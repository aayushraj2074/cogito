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
    // Ensure we always return a number, defaulting to 5 if the flow returns a non-numeric value.
    if (typeof result === 'number' && !isNaN(result)) {
        return result;
    }
    return 5;
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    outputSchema: z.number().min(1).max(10).nullable(), // The final output of the flow should be a number or null.
  },
  async (entryText) => {

    // The prompt's output can be a string or a number, since the LLM might return "7" instead of 7.
    const moodPrompt = ai.definePrompt({
        name: 'moodPrompt',
        input: { schema: z.string() },
        output: { schema: z.union([z.number(), z.string()]) },
        prompt: `Analyze the sentiment of the following diary entry and rate the mood on a scale of 1 to 10, where 1 is extremely negative, 5 is neutral, and 10 is extremely positive. Respond with ONLY a single number representing the score.

        Diary Entry:
        "{{{input}}}"
        `,
    });
    
    const { output } = await moodPrompt(entryText);
    
    // Coerce the output to a number.
    if (typeof output === 'string') {
        const parsed = parseInt(output, 10);
        if (!isNaN(parsed)) {
            return parsed;
        }
    }
    if (typeof output === 'number') {
        return output;
    }

    // If parsing fails or output is not a number/string, return null.
    // The calling function (calculateMood) will handle this null by defaulting to 5.
    return null;
  }
);
