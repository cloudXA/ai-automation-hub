import { generateText } from '../models/aiClient.js';
import {
  searchKnowledge,
  upsertKnowledge,
  type KnowledgeDocument,
  type KnowledgeHit,
} from './knowledgeStore.js';

export interface KnowledgeQueryInput {
  question: string;
  topK?: number;
}

export interface KnowledgeQueryResult {
  answer: string;
  hits: KnowledgeHit[];
}

export const ingestKnowledge = async (document: KnowledgeDocument): Promise<KnowledgeDocument> =>
  upsertKnowledge(document);

export const queryKnowledge = async (input: KnowledgeQueryInput): Promise<KnowledgeQueryResult> => {
  const hits = await searchKnowledge(input.question, input.topK ?? 5);
  const answer = await generateText({
    maxOutputTokens: 5000,
    prompt: JSON.stringify(
      {
        context: hits.map((hit) => ({
          id: hit.document.id,
          metadata: hit.document.metadata ?? {},
          score: hit.score,
          text: hit.document.text.slice(0, 8000),
        })),
        question: input.question,
      },
      null,
      2,
    ),
    reasoningEffort: 'low',
    role: 'pageAnalyze',
    system:
      'Answer from the provided knowledge context. Cite document ids inline. If context is insufficient, say what is missing.',
  });

  return { answer, hits };
};

