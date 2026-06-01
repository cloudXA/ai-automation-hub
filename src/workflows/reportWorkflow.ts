import { generateText } from '../models/aiClient.js';
import type { ModelRole } from '../models/modelRoles.js';

export interface ReportInput {
  audience?: string;
  data: unknown;
  format?: 'markdown' | 'plain';
  modelRole?: ModelRole;
  title: string;
}

export interface ReportResult {
  content: string;
  modelRole: ModelRole;
}

export const runReportWorkflow = async (input: ReportInput): Promise<ReportResult> => {
  const modelRole = input.modelRole ?? 'reportWriter';
  const content = await generateText({
    maxOutputTokens: 8000,
    prompt: JSON.stringify(
      {
        audience: input.audience ?? 'technical operator',
        data: input.data,
        format: input.format ?? 'markdown',
        title: input.title,
      },
      null,
      2,
    ),
    reasoningEffort: 'low',
    role: modelRole,
    system:
      'You write concise automation reports. Include key findings, anomalies, likely causes, and recommended next actions. Do not fabricate numbers.',
  });

  return { content, modelRole };
};

