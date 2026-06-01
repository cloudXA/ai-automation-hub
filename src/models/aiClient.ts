import { env } from '../config/env.js';
import { extractJson } from './json.js';
import { getModelRoles, type ModelRole } from './modelRoles.js';

export interface AiRequest {
  maxOutputTokens?: number;
  prompt: string;
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
  role: ModelRole;
  system: string;
  temperature?: number;
}

interface ChatMessage {
  content: string;
  role: 'system' | 'user';
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

interface ResponsesApiResponse {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      text?: string;
      type?: string;
    }>;
  }>;
}

const joinUrl = (baseUrl: string, path: string): string => {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};

const assertGatewayConfigured = (): void => {
  if (!env.aiGatewayBaseUrl || !env.aiGatewayApiKey) {
    throw new Error('AI gateway is not configured. Set AI_GATEWAY_BASE_URL and AI_GATEWAY_API_KEY.');
  }
};

const buildHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${env.aiGatewayApiKey}`,
  'Content-Type': 'application/json',
});

const readErrorBody = async (response: Response): Promise<string> => {
  try {
    return await response.text();
  } catch {
    return response.statusText;
  }
};

const parseResponsesText = (json: ResponsesApiResponse): string => {
  if (json.output_text) {
    return json.output_text;
  }

  const chunks =
    json.output?.flatMap((item) => item.content ?? []).map((content) => content.text).filter(Boolean) ?? [];

  if (chunks.length > 0) {
    return chunks.join('\n');
  }

  throw new Error('Responses API result did not include output text.');
};

const requestChatCompletion = async (
  model: string,
  messages: ChatMessage[],
  request: AiRequest,
  jsonOnly: boolean,
): Promise<string> => {
  const body: Record<string, unknown> = {
    model,
    messages,
  };

  if (request.maxOutputTokens) {
    body.max_tokens = request.maxOutputTokens;
    body.max_completion_tokens = request.maxOutputTokens;
  }

  if (request.temperature !== undefined) {
    body.temperature = request.temperature;
  }

  if (request.reasoningEffort) {
    body.reasoning_effort = request.reasoningEffort;
  }

  if (jsonOnly) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(joinUrl(env.aiGatewayBaseUrl, env.aiChatPath), {
    body: JSON.stringify(body),
    headers: buildHeaders(),
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`Chat completion failed: ${response.status} ${await readErrorBody(response)}`);
  }

  const json = (await response.json()) as ChatCompletionResponse;
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Chat completion result did not include message content.');
  }

  return content;
};

const requestResponsesCompletion = async (
  model: string,
  messages: ChatMessage[],
  request: AiRequest,
  jsonOnly: boolean,
): Promise<string> => {
  const body: Record<string, unknown> = {
    input: messages,
    model,
  };

  if (request.maxOutputTokens) {
    body.max_output_tokens = request.maxOutputTokens;
  }

  if (request.reasoningEffort) {
    body.reasoning = { effort: request.reasoningEffort };
  }

  if (jsonOnly) {
    body.text = { format: { type: 'json_object' } };
  }

  const response = await fetch(joinUrl(env.aiGatewayBaseUrl, env.aiResponsesPath), {
    body: JSON.stringify(body),
    headers: buildHeaders(),
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`Responses completion failed: ${response.status} ${await readErrorBody(response)}`);
  }

  return parseResponsesText((await response.json()) as ResponsesApiResponse);
};

export const generateText = async (request: AiRequest): Promise<string> => {
  assertGatewayConfigured();

  const roles = getModelRoles();
  const config = roles[request.role];
  const messages: ChatMessage[] = [
    { role: 'system', content: request.system },
    { role: 'user', content: request.prompt },
  ];

  if (config.mode === 'responses') {
    return requestResponsesCompletion(config.model, messages, request, false);
  }

  return requestChatCompletion(config.model, messages, request, false);
};

export const generateJson = async <T>(request: AiRequest): Promise<T> => {
  const text = await generateText({
    ...request,
    prompt: `${request.prompt}\n\nReturn valid JSON only. Do not wrap it in Markdown.`,
  });

  return extractJson(text) as T;
};

