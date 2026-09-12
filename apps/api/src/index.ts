import { buildApp } from './server.ts';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

const app = buildApp({ logger: true });

try {
  await app.listen({ port, host });
  app.log.info(`Maijia API sur http://${host}:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
