import { env } from './config/env.js';
import { buildServer } from './http/server.js';

const server = await buildServer();

await server.listen({
  host: '0.0.0.0',
  port: env.port,
});

