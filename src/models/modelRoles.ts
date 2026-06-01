import { env, type ApiMode } from '../config/env.js';

export const modelRoleNames = [
  'cheapExtract',
  'pageAnalyze',
  'workflowPlanner',
  'codeAgent',
  'reportWriter',
  'deepReview',
  'visionValidator',
] as const;

export type ModelRole = (typeof modelRoleNames)[number];

export interface ModelRoleConfig {
  mode: ApiMode;
  model: string;
  purpose: string;
}

export const getModelRoles = (): Record<ModelRole, ModelRoleConfig> => ({
  cheapExtract: {
    model: env.models.cheapExtract,
    mode: env.modelModes.cheapExtract,
    purpose: 'Low-cost batch extraction, classification, and simple summaries.',
  },
  pageAnalyze: {
    model: env.models.pageAnalyze,
    mode: env.modelModes.pageAnalyze,
    purpose: 'Long webpage analysis, schema extraction, and messy-page reasoning.',
  },
  workflowPlanner: {
    model: env.models.workflowPlanner,
    mode: env.modelModes.workflowPlanner,
    purpose: 'Automation planning, form mapping, guardrails, and fallback decisions.',
  },
  codeAgent: {
    model: env.models.codeAgent,
    mode: env.modelModes.codeAgent,
    purpose: 'Code diffs, PR summaries, implementation risks, and test suggestions.',
  },
  reportWriter: {
    model: env.models.reportWriter,
    mode: env.modelModes.reportWriter,
    purpose: 'Narrative reports, executive summaries, and action recommendations.',
  },
  deepReview: {
    model: env.models.deepReview,
    mode: env.modelModes.deepReview,
    purpose: 'High-risk release review and complex second-pass reasoning.',
  },
  visionValidator: {
    model: env.models.visionValidator,
    mode: env.modelModes.visionValidator,
    purpose: 'Screenshot/UI validation when a visual-capable endpoint is wired in.',
  },
});

