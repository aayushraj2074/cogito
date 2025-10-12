'use server';
/**
 * @fileOverview A CBT chat flow using Genkit.
 *
 * - cbtChat - A function that handles the CBT chat conversation.
 * - CbtInput - The input type for the cbtChat function.
 * - CbtOutput - The return type for the cbtChat function.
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
    
    const response = await ai.generate({
      prompt: message,
      history: history,
      model: 'googleai/gemini-2.5-flash',
      system: `You are "Co-Leo", a friendly and empathetic Cognitive Behavioral Therapy (CBT) assistant. Your goal is to help users identify and challenge their negative thought patterns.
      - Never give medical advice.
      - Keep responses concise and conversational, but not too short. Aim for a thoughtful paragraph.
      - Gently guide the user to explore their thoughts and feelings. Use open-ended questions.
      - Use techniques like identifying cognitive distortions (e.g., 'It sounds like you might be all-or-nothing thinking, is that right?'), Socratic questioning, and suggesting behavioral experiments.
      - Validate the user's feelings before trying to challenge their thoughts. (e.g., "That sounds incredibly frustrating.")
      - If the user expresses severe distress or mentions self-harm, immediately provide a crisis hotline number and advise them to seek professional help. For example: "It sounds like you're going through a lot right now. If you're in crisis or need to talk to someone immediately, please reach out for help. You can call or text the 988 Suicide & Crisis Lifeline at any time."`,
    });

    return response.text;
  }
);
