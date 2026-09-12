import type { FastifyInstance } from 'fastify';
import { lexemeById } from '@maijia/content';
import { newId } from '../lib/auth.ts';
import { queryAll, queryOne } from '../lib/db.ts';
import { schedule, type CardState, type Grade } from '../lib/srs.ts';
import { httpError } from '../server.ts';

interface CardRow {
  id: string;
  lexeme_id: string;
  due_at: string;
  interval_days: number;
  ease: number;
  reps: number;
  lapses: number;
}

const GRADES = new Set<Grade>(['again', 'hard', 'good', 'easy']);
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export function registerReviewRoutes(app: FastifyInstance): void {
  /** Cartes dues, les plus en retard d'abord. */
  app.get<{ Querystring: { limit?: string } }>('/review/due', async (req) => {
    const userId = app.requireUser(req);
    const parsed = Number(req.query.limit ?? DEFAULT_LIMIT);
    const limit = Number.isFinite(parsed)
      ? Math.min(MAX_LIMIT, Math.max(1, Math.trunc(parsed)))
      : DEFAULT_LIMIT;

    const rows = queryAll<CardRow>(
      app.db,
      `SELECT id, lexeme_id, due_at, interval_days, ease, reps, lapses
       FROM cards WHERE user_id = ? AND due_at <= ?
       ORDER BY due_at ASC LIMIT ?`,
      userId,
      new Date().toISOString(),
      limit,
    );

    return {
      cards: rows.flatMap((r) => {
        const lexeme = lexemeById.get(r.lexeme_id);
        // Une carte dont le lexème a disparu du contenu n'est pas jouable ;
        // on l'omet plutôt que d'envoyer une fiche vide au client.
        if (!lexeme) return [];
        return [
          {
            cardId: r.id,
            lexeme,
            dueAt: r.due_at,
            intervalDays: r.interval_days,
            reps: r.reps,
          },
        ];
      }),
    };
  });

  /** Enregistre une réponse et replanifie la carte. */
  app.post<{ Body: { cardId?: string; grade?: string } }>(
    '/review/answer',
    async (req) => {
      const userId = app.requireUser(req);
      const grade = req.body?.grade as Grade | undefined;
      const cardId = req.body?.cardId;

      if (!cardId) throw httpError(400, 'cardId manquant');
      if (!grade || !GRADES.has(grade)) {
        throw httpError(400, 'grade doit valoir again, hard, good ou easy');
      }

      const row = queryOne<CardRow>(
        app.db,
        `SELECT id, lexeme_id, due_at, interval_days, ease, reps, lapses
         FROM cards WHERE id = ? AND user_id = ?`,
        cardId,
        userId,
      );
      if (!row) throw httpError(404, 'Carte introuvable');

      const state: CardState = {
        intervalDays: row.interval_days,
        ease: row.ease,
        reps: row.reps,
        lapses: row.lapses,
      };
      const now = new Date();
      const next = schedule(state, grade, now);

      app.db
        .prepare(
          `UPDATE cards SET due_at = ?, interval_days = ?, ease = ?, reps = ?,
                            lapses = ?, last_reviewed_at = ?
           WHERE id = ?`,
        )
        .run(
          next.dueAt.toISOString(),
          next.intervalDays,
          next.ease,
          next.reps,
          next.lapses,
          now.toISOString(),
          row.id,
        );

      app.db
        .prepare(
          `INSERT INTO review_log (id, user_id, lexeme_id, grade, interval_days, reviewed_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(newId(), userId, row.lexeme_id, grade, next.intervalDays, now.toISOString());

      return {
        cardId: row.id,
        dueAt: next.dueAt.toISOString(),
        intervalDays: next.intervalDays,
        ease: next.ease,
        reps: next.reps,
      };
    },
  );

  /** Volume de révisions des 30 derniers jours, pour le profil. */
  app.get('/review/stats', async (req) => {
    const userId = app.requireUser(req);
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();

    const perDay = queryAll<{ day: string; n: number }>(
      app.db,
      `SELECT substr(reviewed_at, 1, 10) AS day, COUNT(*) AS n
       FROM review_log WHERE user_id = ? AND reviewed_at >= ?
       GROUP BY day ORDER BY day ASC`,
      userId,
      since,
    );

    const known = queryOne<{ n: number }>(
      app.db,
      'SELECT COUNT(*) AS n FROM cards WHERE user_id = ? AND interval_days >= 7',
      userId,
    ) ?? { n: 0 };

    const total = queryOne<{ n: number }>(
      app.db,
      'SELECT COUNT(*) AS n FROM cards WHERE user_id = ?',
      userId,
    ) ?? { n: 0 };

    return {
      perDay,
      /** Cartes dont l'intervalle dépasse une semaine : acquis durable. */
      consolidated: known.n,
      totalCards: total.n,
    };
  });
}
