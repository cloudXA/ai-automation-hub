import dotenv from 'dotenv';

dotenv.config();

export type ApiMode = 'chat' | 'responses';

const readNumber = (name: string, fallback: number): number => {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const readApiMode = (name: string, fallback: ApiMode): ApiMode => {
  const value = process.env[name];
  return value === 'responses' || value === 'chat' ? value : fallback;
};

export const env = {
  port: readNumber('PORT', 4318),
  dataDir: process.env.DATA_DIR ?? '.data',
  screenshotDir: process.env.SCREENSHOT_DIR ?? 'screenshots',
  aiGatewayBaseUrl: process.env.AI_GATEWAY_BASE_URL ?? '',
  aiGatewayApiKey: process.env.AI_GATEWAY_API_KEY ?? '',
  aiChatPath: process.env.AI_CHAT_PATH ?? '/chat/completions',
  aiResponsesPath: process.env.AI_RESPONSES_PATH ?? '/responses',
  githubToken: process.env.GITHUB_TOKEN ?? '',
  n8nWebhookBaseUrl: process.env.N8N_WEBHOOK_BASE_URL ?? '',
  models: {
    cheapExtract: process.env.MODEL_CHEAP_EXTRACT ?? 'gemini-2.5-flash-lite',
    pageAnalyze: process.env.MODEL_PAGE_ANALYZE ?? 'gemini-2.5-flash',
    workflowPlanner: process.env.MODEL_WORKFLOW_PLANNER ?? 'claude-sonnet-4-6',
    codeAgent: process.env.MODEL_CODE_AGENT ?? 'gpt-5.3-codex',
    reportWriter: process.env.MODEL_REPORT_WRITER ?? 'gpt-5.2',
    deepReview: process.env.MODEL_DEEP_REVIEW ?? 'claude-opus-4-6-v1',
    visionValidator: process.env.MODEL_VISION_VALIDATOR ?? 'gpt-4.1-mini',
  },
  modelModes: {
    cheapExtract: readApiMode('MODEL_CHEAP_EXTRACT_MODE', 'chat'),
    pageAnalyze: readApiMode('MODEL_PAGE_ANALYZE_MODE', 'chat'),
    workflowPlanner: readApiMode('MODEL_WORKFLOW_PLANNER_MODE', 'chat'),
    codeAgent: readApiMode('MODEL_CODE_AGENT_MODE', 'responses'),
    reportWriter: readApiMode('MODEL_REPORT_WRITER_MODE', 'chat'),
    deepReview: readApiMode('MODEL_DEEP_REVIEW_MODE', 'chat'),
    visionValidator: readApiMode('MODEL_VISION_VALIDATOR_MODE', 'chat'),
  },
};

