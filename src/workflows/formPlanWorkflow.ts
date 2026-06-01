import { crawlWebPage } from '../connectors/webCrawler.js';
import { generateJson } from '../models/aiClient.js';

export interface FormPlanInput {
  profile: Record<string, unknown>;
  url: string;
}

export interface FormPlanField {
  action: 'check' | 'fill' | 'select' | 'skip' | 'uncheck';
  confidence: number;
  label?: string;
  reason: string;
  requiresHumanConfirm: boolean;
  selector: string;
  value?: string;
  valueSource?: string;
}

export interface FormPlanResult {
  fields: FormPlanField[];
  overallConfidence: number;
  submit: {
    reason: string;
    requiresHumanConfirm: boolean;
    selector?: string;
  };
  url: string;
  warnings: string[];
}

const system = [
  'You create safe browser form-filling plans.',
  'Never invent profile data.',
  'Never auto-submit high-risk forms.',
  'Mark ambiguous, destructive, financial, publishing, email-sending, or production-change actions as requiresHumanConfirm=true.',
  'Use selectors from selectorHint whenever possible.',
].join(' ');

export const runFormPlanWorkflow = async (input: FormPlanInput): Promise<FormPlanResult> => {
  const page = await crawlWebPage(input.url);

  return generateJson<FormPlanResult>({
    maxOutputTokens: 8000,
    prompt: JSON.stringify(
      {
        expectedOutput: {
          fields: [
            {
              action: 'fill | select | check | uncheck | skip',
              confidence: '0..1',
              label: 'visible label when available',
              reason: 'why this value maps to this field',
              requiresHumanConfirm: 'boolean',
              selector: 'CSS selector to use',
              value: 'value to fill/select when action needs one',
              valueSource: 'profile path or literal source',
            },
          ],
          overallConfidence: '0..1',
          submit: {
            reason: 'why submit is or is not safe',
            requiresHumanConfirm: true,
            selector: 'submit button selector when obvious',
          },
          url: input.url,
          warnings: ['array of warnings'],
        },
        forms: page.forms,
        profile: input.profile,
        title: page.title,
        url: input.url,
      },
      null,
      2,
    ),
    reasoningEffort: 'medium',
    role: 'workflowPlanner',
    system,
  });
};

