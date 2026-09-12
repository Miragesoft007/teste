/**
 * Crée un compte de démonstration avec de la progression, pour lancer le mobile
 * sur des écrans peuplés sans cliquer dix leçons à la main.
 *
 *   npm run seed -w @maijia/api
 */
import { units } from '@maijia/content';
import { hashPassword, newId } from '../lib/auth.ts';
import { openDb } from '../lib/db.ts';
import { dayKey, lessonXp } from '../lib/progress.ts';
import { newCard, schedule } from '../lib/srs.ts';

const EMAIL = 'demo@maijia.app';
const PASSWORD = 'demo1234';

const db = openDb();

db.prepare('DELETE FROM users WHERE email = ?').run(EMAIL);

const userId = newId();
const now = new Date();
db.prepare(
  `INSERT INTO users (id, email, password_hash, display_name, created_at, xp, streak, last_active_day)
   VALUES (?, ?, ?, ?, ?, 0, 0, NULL)`,
).run(userId, EMAIL, hashPassword(PASSWORD), 'Démo', now.toISOString());

// Première unité terminée, la suivante entamée : de quoi voir un parcours
// partiellement déverrouillé.
const done = [units[0]!.lessons, units[1]!.lessons.slice(0, 1)].flat();

let xp = 0;
for (const lesson of done) {
  const total = lesson.exercises.length;
  const correct = Math.max(1, total - 1);
  const earned = lessonXp(lesson.xp, correct, total);
  xp += earned;

  db.prepare(
    `INSERT INTO lesson_completions
       (id, user_id, lesson_id, correct_count, total_count, xp_earned, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(newId(), userId, lesson.id, correct, total, earned, now.toISOString());

  for (const lexemeId of lesson.lexemeIds) {
    const next = schedule(newCard(), 'good', now);
    db.prepare(
      `INSERT INTO cards (id, user_id, lexeme_id, due_at, interval_days, ease, reps, lapses, last_reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, lexeme_id) DO NOTHING`,
    ).run(
      newId(),
      userId,
      lexemeId,
      // Dues tout de suite, pour que l'écran de révision ne soit pas vide.
      now.toISOString(),
      next.intervalDays,
      next.ease,
      next.reps,
      next.lapses,
      now.toISOString(),
    );
  }
}

db.prepare('UPDATE users SET xp = ?, streak = ?, last_active_day = ? WHERE id = ?').run(
  xp,
  4,
  dayKey(now),
  userId,
);

console.log(`Compte de démonstration prêt : ${EMAIL} / ${PASSWORD}`);
console.log(`${done.length} leçons terminées, ${xp} XP, série de 4 jours.`);
