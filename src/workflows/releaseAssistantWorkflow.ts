import { generateJson } from '../models/aiClient.js';

export interface ReleaseAssistantInput {
  changelog?: string;
  ciStatus?: string;
  diffSummary?: string;
  rolloutPlan?: string;
  serviceName: string;
}

export interface ReleaseAssistantResult {
  goNoGo: 'go' | 'hold' | 'needs-human-review';
  missingChecks: string[];
  releaseNotes: string;
  risks: string[];
  rollbackPlan: string[];
  verificationPlan: string[];
}

export const runReleaseAssistantWorkflow = async (
  input: ReleaseAssistantInput,
): Promise<ReleaseAssistantResult> =>
  generateJson<ReleaseAssistantResult>({
    maxOutputTokens: 7000,
    prompt: JSON.stringify(input, null, 2),
    reasoningEffort: 'medium',
    role: 'workflowPlanner',
    system:
      'You are a release assistant. Assess release readiness, summarize risks, propose verification and rollback steps, and require human review for unsafe changes. Return JSON only.',
  });

