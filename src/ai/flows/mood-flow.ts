'use server';
/**
 * @fileOverview A Genkit flow to analyze the mood of a text entry.
 *
 * - calculateMood - A function that takes text and returns a mood score from 1-10.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MoodInputSchema, MoodOutputSchema, type MoodInput, type MoodOutput } from '@/lib/definitions';


export async function calculateMood(input: MoodInput): Promise<{ score: MoodOutput; llmResponse: string }> {
    try {
        const { score, llmResponse } = await moodFlow(input);
        return { score, llmResponse };
    } catch (e) {
        console.error("Mood analysis flow failed, defaulting to 8:", e);
        return { score: 8, llmResponse: "Flow failed" };
    }
}


const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    outputSchema: z.object({ 
        score: z.number().min(1).max(10),
        llmResponse: z.string(),
    })
  },
  async (entryText) => {
    
    const llmResponse = await ai.generate({
        model: 'googleai/gemini-2.5-flash',
        system: `You are a sentiment analysis expert. Your task is to read a diary entry and rate its overall mood on a scale of 1 to 10.
        Your response must be a JSON object with a single key "mood" containing your score.
        Use the following scale to guide your rating:
        - 1: Overwhelmingly Negative. Feelings of despair, deep sadness, grief, or hopelessness.
        - 2: Very Negative. Strong feelings of sadness, anger, anxiety, or loneliness.
        - 3: Negative. Clear presence of negative emotions like frustration, worry, or disappointment.
        - 4: Slightly Negative. A hint of negativity, feeling down, bothered, or pessimistic.
        - 5: Neutral. The text is objective, unemotional, or contains an equal balance of positive and negative feelings.
        - 6: Slightly Positive. A hint of optimism, feeling okay, content, or mildly pleased.
        - 7: Positive. Clear presence of positive emotions like happiness, gratitude, or relief.
        - 8: Very Positive. Strong feelings of joy, excitement, or pride.
        - 9: Extremely Positive. Expresses deep happiness, success, and well-being.
        - 10: Pure Joy & Elation. Overwhelmingly positive, ecstatic, or blissful state.`,
        prompt: `Diary Entry: {{{content}}}`,
        output: {
            schema: z.object({ mood: z.number().min(1).max(10).describe("The mood score from 1 to 10.") })
        },
        promptVariables: entryText,
    });

    const output = llmResponse.output();
    const score = output?.mood ?? 8;
    
    return { score, llmResponse: llmResponse.text };
  }
);
