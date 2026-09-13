import type { FastifyInstance } from 'fastify';
import { lexemeById, lexemes } from '@maijia/content';
import { newId } from '../lib/auth.ts';
import { queryAll, queryOne } from '../lib/db.ts';
import { clampGoal, planDay } from '../lib/daily.ts';
import { dayKey } from '../lib/progress.ts';
import { newCard } from '../lib/srs.ts';
import { httpError } from '../server.ts';

/**
 * La séance du jour : N mots nouveaux, puis les révisions dues.
 *
 * C'est le point d'entrée quotidien, distinct du parcours en leçons. Le
 * parcours enseigne des situations ; la séance assure le volume — sans volume,
 * on ne dépasse jamais le stade des salutations.
 */
export function registerDailyRoutes(app: FastifyInstance): void {
  app.get('/daily', async (req) => {
    const userId = app.requireUser(req);
    const now = new Date();
    const today = dayKey(now);

    const user = queryOne<{ daily_goal_words: number; streak: number }>(
      app.db,
      'SELECT daily_goal_words, streak FROM users WHERE id = ?',
      userId,
    );
    if (!user) throw httpError(404, 'Utilisateur introuvable');

    const seenRows = queryAll<{ lexeme_id: string }>(
      app.db,
      'SELECT lexeme_id FROM cards WHERE user_id = ?',
      userId,
    );
    const seen = new Set(seenRows.map((r) => r.lexeme_id));

    const introduced = queryOne<{ n: number }>(
      app.db,
      `SELECT COUNT(*) AS n FROM cards
       WHERE user_id = ? AND substr(created_at, 1, 10) = ?`,
      userId,
      today,
    ) ?? { n: 0 };

    const plan = planDay({
      orderedLexemeIds: lexemes.map((l) => l.id),
      seen,
      introducedToday: introduced.n,
      // Borné à la lecture aussi : une valeur écrite avant l'ajout des bornes
      // ne doit pas produire une séance ingérable.
      goalWords: clampGoal(user.daily_goal_words),
    });

    const dueRows = queryAll<{ id: string; lexeme_id: string; due_at: string }>(
      app.db,
      `SELECT id, lexeme_id, due_at FROM cards
       WHERE user_id = ? AND due_at <= ? ORDER BY due_at ASC LIMIT 40`,
      userId,
      now.toISOString(),
    );

    return {
      ...plan,
      streak: user.streak,
      newWords: plan.newLexemeIds.flatMap((id) => {
        const lexeme = lexemeById.get(id);
        return lexeme ? [lexeme] : [];
      }),
      dueCount: dueRows.length,
    };
  });

  /**
   * Marque un mot comme découvert : crée sa carte, due immédiatement pour que
   * la première révision tombe dans la même séance.
   */
  app.post<{ Body: { lexemeId?: string } }>('/daily/learn', async (req, reply) => {
    const userId = app.requireUser(req);
    const lexemeId = req.body?.lexemeId;
    if (!lexemeId || !lexemeById.has(lexemeId)) {
      throw httpError(400, 'Mot inconnu');
    }

    const now = new Date();
    const card = newCard();

    // Idempotent : rejouer la séance ne doit pas gonfler le compteur du jour ni
    // réinitialiser une carte déjà travaillée.
    app.db
      .prepare(
        `INSERT INTO cards
           (id, user_id, lexeme_id, due_at, interval_days, ease, reps, lapses, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, lexeme_id) DO NOTHING`,
      )
      .run(
        newId(),
        userId,
        lexemeId,
        now.toISOString(),
        card.intervalDays,
        card.ease,
        card.reps,
        card.lapses,
        now.toISOString(),
      );

    const introduced = queryOne<{ n: number }>(
      app.db,
      `SELECT COUNT(*) AS n FROM cards
       WHERE user_id = ? AND substr(created_at, 1, 10) = ?`,
      userId,
      dayKey(now),
    ) ?? { n: 0 };

    return reply.status(201).send({ lexemeId, introducedToday: introduced.n });
  });

  /** Règle l'objectif quotidien. */
  app.patch<{ Body: { dailyGoalWords?: number } }>('/daily/goal', async (req) => {
    const userId = app.requireUser(req);
    const requested = req.body?.dailyGoalWords;
    if (typeof requested !== 'number') {
      throw httpError(400, 'dailyGoalWords doit être un nombre');
    }

    const goal = clampGoal(requested);
    app.db
      .prepare('UPDATE users SET daily_goal_words = ? WHERE id = ?')
      .run(goal, userId);

    return { dailyGoalWords: goal };
  });
}
