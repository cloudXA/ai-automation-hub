import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export interface KnowledgeDocument {
  id: string;
  metadata?: Record<string, unknown>;
  text: string;
}

export interface KnowledgeHit {
  document: KnowledgeDocument;
  score: number;
}

const storePath = (): string => path.resolve(env.dataDir, 'knowledge.json');

const normalize = (value: string): string[] =>
  value
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

export const readKnowledge = async (): Promise<KnowledgeDocument[]> => {
  try {
    const content = await readFile(storePath(), 'utf8');
    return JSON.parse(content) as KnowledgeDocument[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }
};

export const upsertKnowledge = async (document: KnowledgeDocument): Promise<KnowledgeDocument> => {
  await mkdir(env.dataDir, { recursive: true });
  const documents = await readKnowledge();
  const next = [...documents.filter((item) => item.id !== document.id), document];
  await writeFile(storePath(), JSON.stringify(next, null, 2));
  return document;
};

export const searchKnowledge = async (query: string, topK = 5): Promise<KnowledgeHit[]> => {
  const terms = new Set(normalize(query));
  const documents = await readKnowledge();

  return documents
    .map((document) => {
      const tokens = normalize(`${document.id} ${JSON.stringify(document.metadata ?? {})} ${document.text}`);
      const score = tokens.reduce((total, token) => total + (terms.has(token) ? 1 : 0), 0);
      return { document, score };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
};

