import { env } from '../config/env.js';

export const triggerN8nWebhook = async <TInput, TOutput>(
  path: string,
  payload: TInput,
): Promise<TOutput> => {
  if (!env.n8nWebhookBaseUrl) {
    throw new Error('N8N_WEBHOOK_BASE_URL is not configured.');
  }

  const url = new URL(path.replace(/^\/+/, ''), `${env.n8nWebhookBaseUrl.replace(/\/+$/, '')}/`);
  const response = await fetch(url, {
    body: JSON.stringify(payload),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`n8n webhook failed: ${response.status} ${await response.text()}`);
  }

  return (await response.json()) as TOutput;
};

