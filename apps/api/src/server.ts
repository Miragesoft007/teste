import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyRequest,
} from 'fastify';
import { curriculum, validateCurriculum } from '@maijia/content';
import { openDb, type Db } from './lib/db.ts';
import { verifyToken } from './lib/auth.ts';
import { registerAuthRoutes } from './routes/auth.ts';
import { registerCurriculumRoutes } from './routes/curriculum.ts';
import { registerDailyRoutes } from './routes/daily.ts';
import { registerProgressRoutes } from './routes/progress.ts';
import { registerReviewRoutes } from './routes/review.ts';

export interface AppOptions {
  db?: Db;
  jwtSecret?: string;
  logger?: boolean;
}

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
    jwtSecret: string;
    /** Renvoie l'id utilisateur ou termine la requête en 401. */
    requireUser: (req: FastifyRequest) => string;
  }
}

/** Secret de repli, utilisable en développement uniquement. */
const DEV_JWT_SECRET = 'dev-secret-change-me';

class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export const httpError = (status: number, message: string): HttpError =>
  new HttpError(status, message);

export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });

  const problems = validateCurriculum(curriculum);
  if (problems.length > 0) {
    // Un contenu incohérent produit des leçons injouables : mieux vaut refuser
    // de démarrer que servir des exercices sans bonne réponse.
    throw new Error(`Contenu invalide :\n${problems.join('\n')}`);
  }

  app.decorate('db', options.db ?? openDb());

  const jwtSecret =
    options.jwtSecret ?? process.env.JWT_SECRET ?? DEV_JWT_SECRET;
  if (jwtSecret === DEV_JWT_SECRET && process.env.NODE_ENV === 'production') {
    // Avec un secret connu, n'importe qui peut forger un jeton valide pour
    // n'importe quel compte. Refuser de démarrer est la seule réponse sûre.
    throw new Error(
      'JWT_SECRET doit être défini en production : le secret de développement laisserait forger des jetons.',
    );
  }
  app.decorate('jwtSecret', jwtSecret);

  app.decorate('requireUser', function (this: FastifyInstance, req: FastifyRequest): string {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw httpError(401, 'Authentification requise');
    }
    const payload = verifyToken(header.slice(7), this.jwtSecret);
    if (!payload) throw httpError(401, 'Jeton invalide ou expiré');
    return payload.sub;
  });

  app.setErrorHandler((error: unknown, _req, reply) => {
    if (error instanceof HttpError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    // Les erreurs de schéma de Fastify sont sûres à renvoyer : elles décrivent
    // la requête, pas l'intérieur du serveur.
    const fastifyError = error as FastifyError;
    if (fastifyError?.validation) {
      return reply.status(400).send({ error: fastifyError.message });
    }
    app.log.error(error);
    return reply.status(500).send({ error: 'Erreur interne' });
  });

  app.get('/health', async () => ({
    status: 'ok',
    contentVersion: curriculum.version,
  }));

  registerAuthRoutes(app);
  registerCurriculumRoutes(app);
  registerDailyRoutes(app);
  registerProgressRoutes(app);
  registerReviewRoutes(app);

  return app;
}
