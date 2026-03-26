
'use server';
/**
 * @fileOverview An AI flow to answer questions about the application's scoring process and functionality.
 *
 * - answerQuestion - A function that takes a user's question and returns an answer.
 * - AnswerQuestionInput - The input type for the answerQuestion function.
 * - AnswerQuestionOutput - The return type for the answerQuestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {SCORING_CATEGORIES, RUBRIC_URL} from '@/lib/constants';
import { GUIDE_CONTENT } from '@/lib/guides';

// Format the static knowledge base content for the prompt.
const knowledgeBaseContent = `
## Scoring Rubric ##

Scoring Criteria:
${SCORING_CATEGORIES.map(
  (c) => `
- ${c.title}: ${c.description}`
).join('')}

Grading Scale:
- 9 or 10 (EXCELLENT): Thorough, compelling coverage of all key elements. Superb execution and superior performance.
- 7 or 8 (STRONG): Substantial inclusion of content and details. Above average performance with only minor areas to refine.
- 5 or 6 (GOOD): Reasonable inclusion of content and details. Meets expectations, but room for improvement.
- 3 or 4 (LIMITED): Some attempts to address the criteria, but insufficient detail or clarity.
- 1 or 2 (POOR): Little to no evidence of addressing this area. Major improvement needed.

Full Rubric Document URL: ${RUBRIC_URL}

## Application Functionality ##

### Judge's Guide ###
${GUIDE_CONTENT.judge}

### Admin's Guide ###
${GUIDE_CONTENT.admin}

### Nonprofit's Guide ###
${GUIDE_CONTENT.nonprofit}
`;

const AnswerQuestionInputSchema = z.object({
  question: z.string().describe('The user question about the scoring process.'),
});
export type AnswerQuestionInput = z.infer<typeof AnswerQuestionInputSchema>;

const AnswerQuestionOutputSchema = z.object({
  answer: z
    .string()
    .describe('A helpful and concise answer to the user question based on the provided context.'),
});
export type AnswerQuestionOutput = z.infer<typeof AnswerQuestionOutputSchema>;

export async function answerQuestion(
  input: AnswerQuestionInput
): Promise<AnswerQuestionOutput> {
  return answerQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'answerQuestionPrompt',
  input: {schema: AnswerQuestionInputSchema},
  output: {schema: AnswerQuestionOutputSchema},
  prompt: `You are a helpful assistant for a nonprofit coaching application. Your task is to answer questions based *only* on the provided knowledge base content.

If the answer is not in the knowledge base, say "I'm sorry, I don't have information about that. Please refer to the official documentation or contact an administrator." Do not make up information.

Knowledge Base:
{{{knowledgeBase}}}

User's Question:
"{{{question}}}"
`,
});

const answerQuestionFlow = ai.defineFlow(
  {
    name: 'answerQuestionFlow',
    inputSchema: AnswerQuestionInputSchema,
    outputSchema: AnswerQuestionOutputSchema,
  },
  async (input) => {
    const {output} = await prompt({
      ...input,
      knowledgeBase: knowledgeBaseContent,
    });
    return output!;
  }
);
