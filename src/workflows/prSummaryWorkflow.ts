import { getPullRequestContext } from '../connectors/github.js';
import { generateJson } from '../models/aiClient.js';

export interface PrSummaryInput {
  owner: string;
  pullNumber: number;
  repo: string;
}

export interface PrSummaryResult {
  affectedAreas: string[];
  questions: string[];
  riskLevel: 'low' | 'medium' | 'high';
  summary: string;
  testSuggestions: string[];
}

export const runPrSummaryWorkflow = async (input: PrSummaryInput): Promise<PrSummaryResult> => {
  const context = await getPullRequestContext(input.owner, input.repo, input.pullNumber);

  return generateJson<PrSummaryResult>({
    maxOutputTokens: 7000,
    prompt: JSON.stringify(
      {
        changedFiles: context.changedFiles.map((file) => ({
          additions: file.additions,
          changes: file.changes,
          deletions: file.deletions,
          filename: file.filename,
          patch: file.patch?.slice(0, 5000),
          status: file.status,
        })),
        pullRequest: {
          author: context.author,
          base: context.base,
          body: context.body,
          head: context.head,
          number: context.number,
          state: context.state,
          title: context.title,
          url: context.url,
        },
      },
      null,
      2,
    ),
    reasoningEffort: 'medium',
    role: 'codeAgent',
    system:
      'You summarize pull requests for engineering review. Focus on behavior changes, risk, affected areas, open questions, and missing tests. Return JSON only.',
  });
};

