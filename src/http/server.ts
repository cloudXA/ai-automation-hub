import cors from '@fastify/cors';
import Fastify from 'fastify';
import { z } from 'zod';
import { env } from '../config/env.js';
import { runFormPlan } from '../connectors/playwrightFormRunner.js';
import { getModelRoles, modelRoleNames } from '../models/modelRoles.js';
import { ingestKnowledge, queryKnowledge } from '../knowledge/knowledgeWorkflow.js';
import { runCrawlAnalyzeWorkflow } from '../workflows/crawlAnalyzeWorkflow.js';
import { runFormPlanWorkflow } from '../workflows/formPlanWorkflow.js';
import { runPrSummaryWorkflow } from '../workflows/prSummaryWorkflow.js';
import { runReleaseAssistantWorkflow } from '../workflows/releaseAssistantWorkflow.js';
import { runReportWorkflow } from '../workflows/reportWorkflow.js';

const modelRoleSchema = z.enum(modelRoleNames);

const crawlAnalyzeSchema = z.object({
  extractionGoal: z.string().optional(),
  modelRole: modelRoleSchema.optional(),
  schemaHint: z.record(z.unknown()).optional(),
  url: z.string().url(),
});

const formPlanSchema = z.object({
  profile: z.record(z.unknown()),
  url: z.string().url(),
});

const formRunSchema = z.object({
  dryRun: z.boolean().optional(),
  fields: z.array(
    z.object({
      action: z.enum(['check', 'click', 'fill', 'select', 'uncheck']),
      selector: z.string().min(1),
      value: z.string().optional(),
    }),
  ),
  headless: z.boolean().optional(),
  submitSelector: z.string().optional(),
  url: z.string().url(),
});

const reportSchema = z.object({
  audience: z.string().optional(),
  data: z.unknown(),
  format: z.enum(['markdown', 'plain']).optional(),
  modelRole: modelRoleSchema.optional(),
  title: z.string().min(1),
});

const prSummarySchema = z.object({
  owner: z.string().min(1),
  pullNumber: z.number().int().positive(),
  repo: z.string().min(1),
});

const releaseAssistantSchema = z.object({
  changelog: z.string().optional(),
  ciStatus: z.string().optional(),
  diffSummary: z.string().optional(),
  rolloutPlan: z.string().optional(),
  serviceName: z.string().min(1),
});

const knowledgeIngestSchema = z.object({
  id: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
  text: z.string().min(1),
});

const knowledgeQuerySchema = z.object({
  question: z.string().min(1),
  topK: z.number().int().positive().max(20).optional(),
});

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => schema.parse(value);

export const buildServer = async () => {
  const server = Fastify({
    logger: true,
  });

  await server.register(cors, {
    origin: true,
  });

  server.get('/health', async () => ({
    ok: true,
    service: 'ai-automation-hub',
  }));

  server.get('/models', async () => ({
    gatewayConfigured: Boolean(env.aiGatewayBaseUrl && env.aiGatewayApiKey),
    roles: getModelRoles(),
  }));

  server.post('/workflows/crawl-analyze', async (request) =>
    runCrawlAnalyzeWorkflow(parse(crawlAnalyzeSchema, request.body)),
  );

  server.post('/workflows/form-plan', async (request) =>
    runFormPlanWorkflow(parse(formPlanSchema, request.body)),
  );

  server.post('/workflows/form-run', async (request) => runFormPlan(parse(formRunSchema, request.body)));

  server.post('/workflows/report', async (request) => {
    const payload = parse(reportSchema, request.body);
    return runReportWorkflow({
      ...payload,
      data: payload.data,
    });
  });

  server.post('/workflows/pr-summary', async (request) =>
    runPrSummaryWorkflow(parse(prSummarySchema, request.body)),
  );

  server.post('/workflows/release-assist', async (request) =>
    runReleaseAssistantWorkflow(parse(releaseAssistantSchema, request.body)),
  );

  server.post('/knowledge/ingest', async (request) =>
    ingestKnowledge(parse(knowledgeIngestSchema, request.body)),
  );

  server.post('/knowledge/query', async (request) =>
    queryKnowledge(parse(knowledgeQuerySchema, request.body)),
  );

  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof z.ZodError) {
      void reply.status(400).send({
        error: 'ValidationError',
        issues: error.issues,
      });
      return;
    }

    server.log.error(error);
    void reply.status(500).send({
      error: 'InternalError',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  });

  return server;
};
