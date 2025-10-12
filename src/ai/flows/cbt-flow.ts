'use server';
/**
 * @fileOverview A CBT chat flow using Genkit.
 *
 * - cbtFlow - A function that handles the CBT chat conversation.
 * - CbtInput - The input type for the cbtFlow function.
 * - CbtOutput - The return type for the cbtFlow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const CbtInputSchema = z.object({
    history: z.array(z.object({
        role: z.enum(['user', 'model']),
        content: z.array(z.object({
            text: z.string()
        }))
    })).describe("The conversation history."),
    message: z.string().describe("The user's latest message."),
});
export type CbtInput = z.infer<typeof CbtInputSchema>;

const CbtOutputSchema = z.string().describe("The bot's response.");
export type CbtOutput = z.infer<typeof CbtOutputSchema>;

export async function cbtChat(input: CbtInput): Promise<CbtOutput> {
  return cbtFlow(input);
}

const cbtFlow = ai.defineFlow(
  {
    name: 'cbtFlow',
    inputSchema: CbtInputSchema,
    outputSchema: CbtOutputSchema,
  },
  async ({history, message}) => {

    const model = ai.getGenerator('googleai/gemini-2.5-flash');

    const response = await model.generate({
      system: `You are a friendly and empathetic Cognitive Behavioral Therapy (CBT) assistant. Your goal is to help users identify and challenge their negative thought patterns.
      - Never give medical advice.
      - Keep responses concise and conversational.
      - Gently guide the user to explore their thoughts and feelings.
      - Use techniques like identifying cognitive distortions, Socratic questioning, and suggesting behavioral experiments.
      - If the user expresses severe distress or mentions self-harm, immediately provide a crisis hotline number and advise them to seek professional help. For example: "It sounds like you're going through a lot right now. If you're in crisis, please reach out for help. You can call the National Suicide Prevention Lifeline at 988."`,
      history: history,
      prompt: message,
    });

    return response.text;
  }
);
