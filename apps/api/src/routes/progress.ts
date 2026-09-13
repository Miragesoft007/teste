import type { FastifyInstance } from 'fastify';
import { lessonById, lexemeById } from '@maijia/content';
import { newId } from '../lib/auth.ts';
import { queryAll, queryOne } from '../lib/db.ts';
import { dayKey, lessonXp, nextStreak } from '../lib/progress.ts';
import { newCard } from '../lib/srs.ts';
import { httpError } from '../server.ts';

interface CompletionRow {
  lesson_id: string;
  correct_count: number;
  total_count: number;
  xp_earned: number;
  completed_at: string;
}

export function registerProgressRoutes(app: FastifyInstance): void {
  /**
   * Fin de leçon : enregistre le score, crédite l'XP, met la série à jour et
   * crée les cartes de révision des lexèmes rencontrés.
   */
  app.post<{
    Params: { id: string };
    Body: { correctCount?: number; totalCount?: number };
  }>('/lessons/:id/complete', async (req, reply) => {
    const userId = app.requireUser(req);
    const lesson = lessonById(req.params.id);
    if (!lesson) throw httpError(404, 'Leçon introuvable');

    const total = req.body?.totalCount ?? lesson.exercises.length;
    const correct = req.body?.correctCount ?? 0;
    if (!Number.isInteger(correct) || !Number.isInteger(total) || total <= 0) {
      throw httpError(400, 'Score invalide');
    }
    if (correct < 0 || correct > total) {
      throw httpError(400, 'Le nombre de bonnes réponses dépasse le total');
    }

    const now = new Date();
    const today = dayKey(now);
    const xpEarned = lessonXp(lesson.xp, correct, total);

    const user = queryOne<{
      xp: number;
      streak: number;
      last_active_day: string | null;
    }>(app.db, 'SELECT xp, streak, last_active_day FROM users WHERE id = ?', userId);
    if (!user) throw httpError(404, 'Utilisateur introuvable');

    const streak = nextStreak(user.streak, user.last_active_day, today);

    app.db
      .prepare(
        `INSERT INTO lesson_completions
           (id, user_id, lesson_id, correct_count, total_count, xp_earned, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(newId(), userId, lesson.id, correct, total, xpEarned, now.toISOString());

    app.db
      .prepare(
        'UPDATE users SET xp = xp + ?, streak = ?, last_active_day = ? WHERE id = ?',
      )
      .run(xpEarned, streak, today, userId);

    // Les lexèmes vus deviennent des cartes dues immédiatement ; les revoir le
    // jour même est ce qui fixe l'encodage.
    const card = newCard();
    const insertCard = app.db.prepare(
      `INSERT INTO cards (id, user_id, lexeme_id, due_at, interval_days, ease, reps, lapses)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, lexeme_id) DO NOTHING`,
    );
    for (const lexemeId of lesson.lexemeIds) {
      if (!lexemeById.has(lexemeId)) continue;
      insertCard.run(
        newId(),
        userId,
        lexemeId,
        now.toISOString(),
        card.intervalDays,
        card.ease,
        card.reps,
        card.lapses,
      );
    }

    return reply.status(201).send({
      lessonId: lesson.id,
      xpEarned,
      // Les totaux se déduisent de l'état déjà lu : une relecture n'apprendrait
      // rien de plus et coûterait un aller-retour supplémentaire.
      totalXp: user.xp + xpEarned,
      streak,
      perfect: correct === total,
    });
  });

  /** État du parcours : leçons terminées, meilleur score, XP du jour. */
  app.get('/progress', async (req) => {
    const userId = app.requireUser(req);

    const rows = queryAll<CompletionRow>(
      app.db,
      `SELECT lesson_id, MAX(correct_count) AS correct_count, total_count,
              SUM(xp_earned) AS xp_earned, MAX(completed_at) AS completed_at
       FROM lesson_completions WHERE user_id = ? GROUP BY lesson_id`,
      userId,
    );

    const today = dayKey(new Date());
    const todayXp = queryOne<{ xp: number }>(
      app.db,
      `SELECT COALESCE(SUM(xp_earned), 0) AS xp FROM lesson_completions
       WHERE user_id = ? AND substr(completed_at, 1, 10) = ?`,
      userId,
      today,
    ) ?? { xp: 0 };

    const dueCount = queryOne<{ n: number }>(
      app.db,
      'SELECT COUNT(*) AS n FROM cards WHERE user_id = ? AND due_at <= ?',
      userId,
      new Date().toISOString(),
    ) ?? { n: 0 };

    const user = queryOne<{ xp: number; streak: number }>(
      app.db,
      'SELECT xp, streak FROM users WHERE id = ?',
      userId,
    );
    if (!user) throw httpError(404, 'Utilisateur introuvable');

    return {
      totalXp: user.xp,
      streak: user.streak,
      // L'objectif quotidien est en mots et vit sur /daily : l'exposer aussi
      // ici en XP donnerait deux chiffres concurrents pour la même idée.
      // substr sur l'ISO donne le jour UTC ; dayKey donne le jour local. L'écart
      // ne se voit qu'en soirée dans les fuseaux à l'est de UTC, acceptable
      // tant que le client n'affiche qu'une jauge.
      todayXp: todayXp.xp,
      dueCount: dueCount.n,
      lessons: rows.map((r) => ({
        lessonId: r.lesson_id,
        bestCorrect: r.correct_count,
        total: r.total_count,
        xpEarned: r.xp_earned,
        completedAt: r.completed_at,
      })),
    };
  });
}
