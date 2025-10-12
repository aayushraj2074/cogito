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
    // The flow now guarantees a number, but we keep this as a final safety net.
    if (typeof result === 'number' && !isNaN(result)) {
        return result;
    }
    return 5;
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    // The final output of the flow itself is guaranteed to be a number.
    outputSchema: z.number().min(1).max(10),
  },
  async (entryText) => {

    const moodPrompt = ai.definePrompt({
        name: 'moodPrompt',
        input: { schema: z.string() },
        // The direct output from the LLM can be a number or a string.
        output: { schema: z.union([z.number(), z.string(), z.null()]) },
        prompt: `Analyze the sentiment of the following diary entry and rate the mood on a scale of 1 to 10, where 1 is extremely negative, 5 is neutral, and 10 is extremely positive. Respond with ONLY a single number representing the score.

        Diary Entry:
        "${entryText}"
        `,
    });
    
    const { output } = await moodPrompt(entryText);
    
    // Coerce the output to a number robustly.
    if (typeof output === 'string') {
        const parsed = parseInt(output, 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= 10) {
            return parsed;
        }
    }
    if (typeof output === 'number' && output >= 1 && output <= 10) {
        return output;
    }

    // If parsing fails or the output is invalid (e.g., null, or a non-numeric string), we can try a more structured approach.
    const structuredOutputFlow = ai.defineFlow({
        name: "structuredMoodFlow",
        inputSchema: z.string(),
        outputSchema: z.object({ mood: z.number().min(1).max(10) })
    }, async (text) => {
        const llmResponse = await ai.generate({
            prompt: `Analyze the sentiment of the text and provide a mood score from 1 to 10. Text: "${text}"`,
            model: 'googleai/gemini-2.5-flash',
            output: {
                schema: z.object({ mood: z.number().min(1).max(10) })
            }
        });
        return llmResponse.output() ?? { mood: 5 };
    });

    try {
        const structuredResult = await structuredOutputFlow(entryText);
        return structuredResult.mood;
    } catch (e) {
        // If all else fails, default to 5.
        return 5;
    }
  }
);
