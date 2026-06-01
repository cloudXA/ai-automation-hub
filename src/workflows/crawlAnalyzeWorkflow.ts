import { crawlWebPage, type CrawledPage } from '../connectors/webCrawler.js';
import { generateJson } from '../models/aiClient.js';
import type { ModelRole } from '../models/modelRoles.js';

export interface CrawlAnalyzeInput {
  extractionGoal?: string;
  modelRole?: ModelRole;
  schemaHint?: Record<string, unknown>;
  url: string;
}

export interface CrawlAnalyzeResult {
  extraction: unknown;
  modelRole: ModelRole;
  page: Pick<CrawledPage, 'forms' | 'links' | 'metaDescription' | 'title' | 'url'>;
}

const system = [
  'You extract structured data from web pages for an automation hub.',
  'Prefer factual values from the supplied page text and forms.',
  'If a value is missing, use null instead of inventing it.',
  'Include a confidence number from 0 to 1 and a short warnings array.',
].join(' ');

export const runCrawlAnalyzeWorkflow = async (
  input: CrawlAnalyzeInput,
): Promise<CrawlAnalyzeResult> => {
  const page = await crawlWebPage(input.url);
  const modelRole = input.modelRole ?? 'cheapExtract';

  const extraction = await generateJson<unknown>({
    maxOutputTokens: 6000,
    prompt: JSON.stringify(
      {
        extractionGoal: input.extractionGoal ?? 'Extract the important facts and structure from this page.',
        forms: page.forms,
        links: page.links.slice(0, 30),
        pageText: page.text,
        schemaHint: input.schemaHint ?? {
          summary: 'string',
          entities: ['array of important entities'],
          facts: ['array of factual observations'],
          confidence: 'number',
          warnings: ['array of caveats'],
        },
        title: page.title,
        url: page.url,
      },
      null,
      2,
    ),
    reasoningEffort: 'low',
    role: modelRole,
    system,
  });

  return {
    extraction,
    modelRole,
    page: {
      forms: page.forms,
      links: page.links.slice(0, 30),
      metaDescription: page.metaDescription,
      title: page.title,
      url: page.url,
    },
  };
};

