
'use server';
/**
 * @fileOverview An AI flow to summarize feedback notes for a nonprofit.
 *
 * - summarizeFeedback - A function that takes feedback notes and returns a summary.
 * - SummarizeFeedbackInput - The input type for the summarizeFeedback function.
 * - SummarizeFeedbackOutput - The return type for the summarizeFeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeFeedbackInputSchema = z.object({
  notes: z.array(z.string()).describe('An array of feedback notes from judges.'),
  nonprofitName: z.string().describe('The name of the nonprofit the feedback is for.'),
});
export type SummarizeFeedbackInput = z.infer<typeof SummarizeFeedbackInputSchema>;

const SummarizeFeedbackOutputSchema = z.object({
  summary: z.string().describe('A summary of the provided feedback notes.'),
});
export type SummarizeFeedbackOutput = z.infer<typeof SummarizeFeedbackOutputSchema>;

export async function summarizeFeedback(input: SummarizeFeedbackInput): Promise<SummarizeFeedbackOutput> {
  return summarizeFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeFeedbackPrompt',
  input: {schema: SummarizeFeedbackInputSchema},
  output: {schema: SummarizeFeedbackOutputSchema},
  prompt: `You are a helpful advisor for nonprofits. Your task is to summarize the feedback provided by a panel of judges for a nonprofit named {{{nonprofitName}}}.

The feedback is provided as a collection of notes. Analyze these notes and generate a concise summary. The summary should:
1.  Start with a brief, encouraging opening.
2.  Identify 2-3 common themes or key strengths that multiple judges pointed out.
3.  Identify 2-3 constructive suggestions or areas for improvement that were mentioned.
4.  Conclude with a positive and encouraging closing statement.

Structure your summary into clear paragraphs. Do not simply list the notes. Synthesize the information into a coherent narrative.

Here are the notes:
{{#each notes}}
- {{{this}}}
{{/each}}
`,
});

const summarizeFeedbackFlow = ai.defineFlow(
  {
    name: 'summarizeFeedbackFlow',
    inputSchema: SummarizeFeedbackInputSchema,
    outputSchema: SummarizeFeedbackOutputSchema,
  },
  async (input) => {
    if (input.notes.length === 0) {
      return { summary: "There were no notes provided to summarize." };
    }
    const {output} = await prompt(input);
    return output!;
  }
);
