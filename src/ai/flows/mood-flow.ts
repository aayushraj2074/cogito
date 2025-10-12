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
        // The flow returns an object { mood: number }, so we extract the number.
        return result.mood;
    } catch (e) {
        console.error("Mood analysis flow failed, defaulting to 5:", e);
        // If the flow fails for any reason, return a neutral score.
        return 5;
    }
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    // The output is an object containing the mood, not just the number.
    outputSchema: z.object({ mood: z.number().min(1).max(10) }) 
  },
  async (entryText) => {
    
    const llmResponse = await ai.generate({
        model: 'googleai/gemini-2.5-flash',
        // Use a system prompt for clear, consistent instructions.
        system: `You are a sentiment analysis expert. Your task is to read a diary entry and rate its overall mood on a scale of 1 to 10.
        - 1 represents a very negative, depressed, or sad state.
        - 5 represents a neutral or mixed-emotion state.
        - 10 represents a very happy, joyful, or ecstatic state.
        Analyze the text provided by the user and determine the most appropriate score. Your response must be a JSON object with a single key "mood" containing your score.`,
        prompt: `Diary Entry: "${entryText}"`,
        output: {
            // Enforce the output schema to get reliable JSON.
            schema: z.object({ mood: z.number().min(1).max(10).describe("The mood score from 1 to 10.") })
        }
    });

    // Use .output() which is guaranteed to match the schema or be null.
    const output = llmResponse.output();
    
    // If output is null or undefined for any reason, default to 5.
    return output ?? { mood: 5 };
  }
);
