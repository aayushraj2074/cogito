'use server';
/**
 * @fileOverview A Genkit flow to analyze the mood of a text entry.
 *
 * - calculateMood - A function that takes text and returns a mood score from 1-10 and the raw LLM response.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MoodInputSchema, type MoodInput } from '@/lib/definitions';

// This is the schema for the data we expect from the LLM.
const MoodResponseSchema = z.object({
  mood: z.number().min(1).max(10).describe("The mood score from 1 to 10."),
});

// Define the flow that will be called by our application.
const moodFlow = ai.defineFlow(
  {
    name: 'moodFlow',
    inputSchema: MoodInputSchema,
    // The flow will return an object with the final score and the raw LLM text
    outputSchema: z.object({
      score: z.number(),
      llmResponse: z.string(),
    }),
  },
  async ({ content }) => {
    // Call the Gemini model using ai.generate
    const llmResponse = await ai.generate({
      model: 'googleai/gemini-2.5-flash',
      // The system prompt gives the AI its core instructions.
      system: `You are a sentiment analysis expert. Your task is to read a diary entry and rate its overall mood on a scale of 1 to 10.
        Your response MUST be a JSON object with a single key "mood" containing your score.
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
      // The main prompt just contains the user's content.
      prompt: `Diary Entry: {{{content}}}`,
      // Pass the content to the prompt template.
      promptVariables: { content },
      // Enforce the output format using our Zod schema.
      output: {
        schema: MoodResponseSchema,
      },
    });

    const output = llmResponse.output();
    
    // If the model output is valid, use its score. Otherwise, default to 8.
    const score = output?.mood ?? 8;

    return { score, llmResponse: llmResponse.text };
  }
);

/**
 * An exported function to make the Genkit flow easily accessible from the app.
 * Includes robust error handling.
 */
export async function calculateMood(
  input: MoodInput
): Promise<{ score: number; llmResponse: string }> {
  try {
    const result = await moodFlow(input);
    return result;
  } catch (e: any) {
    console.error('Mood analysis flow failed:', e);
    // If the entire flow fails, return a default score and a failure message.
    return { score: 8, llmResponse: `Flow failed: ${e.message || 'Unknown error'}` };
  }
}
