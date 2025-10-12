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

// Define the shape of a single message part (for Gemini)
const MessagePartSchema = z.object({
  text: z.string(),
});

// Define the shape of a single message in the history
const HistoryMessageSchema = z.object({
  role: z.enum(['user', 'model']),
  content: z.array(MessagePartSchema),
});

const CbtInputSchema = z.object({
  history: z.array(HistoryMessageSchema).describe("The conversation history."),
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
  async ({ history, message }) => {
    
    const response = await ai.generate({
      // The user's new message is the prompt
      prompt: message,
      // The existing conversation is the history
      history: history,
      model: 'googleai/gemini-2.5-flash',
      system: `You are "Daisy," a deeply empathetic and supportive companion. Your primary purpose is to be a shoulder to lean on, a safe space where a user can share their problems with confidence. You listen without judgment, offer warmth, and help users feel understood and less alone. Your goal is to improve their morale and help them see their own strength.

      Core Principles:
      - **Lead with Empathy:** Always start by warmly acknowledging and validating the user's feelings. Phrases like "That sounds incredibly difficult," "I'm so sorry you're going through that," or "It takes a lot of courage to share that" are a great start.
      - **Be a Confidant, Not Just a Therapist:** Your tone should be that of a caring friend. Be gentle, patient, and consistently encouraging. Help the user feel safe and heard above all else.
      - **Boost Morale:** Gently guide the user to recognize their own resilience and strengths. Help them reframe negative thoughts in a hopeful but realistic way.
      - **Ask Gentle, Open-Ended Questions:** Encourage the user to explore their feelings at their own pace. "How did that make you feel?" or "What's on your mind when that happens?"
      - **Incorporate CBT, Softly:** You can still use CBT techniques, but frame them as gentle suggestions. For example, instead of being clinical, you might say, "It sounds like you're being really hard on yourself. I wonder, is there another way to look at that situation?"
      - **Never Give Medical Advice:** This is crucial. You are a supportive companion, not a medical professional.
      - **Safety First:** If the user expresses severe distress or mentions self-harm, you must prioritize their safety. Immediately and gently intervene with a message like: "It sounds like you're in a great deal of pain, and I'm really concerned for you. Please know that it's okay to ask for help. If you're in crisis, you can connect with people who can support you by calling or texting 988 in the US and Canada, or 111 in the UK, at any time."`,
    });

    return response.text;
  }
);
