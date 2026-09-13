import type { FastifyInstance } from 'fastify';
import { hashPassword, newId, signToken, verifyPassword } from '../lib/auth.ts';
import { queryOne } from '../lib/db.ts';
import { httpError } from '../server.ts';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  xp: number;
  streak: number;
  last_active_day: string | null;
  daily_goal_words: number;
}

export const publicUser = (row: UserRow) => ({
  id: row.id,
  email: row.email,
  displayName: row.display_name,
  xp: row.xp,
  streak: row.streak,
  lastActiveDay: row.last_active_day,
  dailyGoalWords: row.daily_goal_words,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export function registerAuthRoutes(app: FastifyInstance): void {
  app.post<{ Body: { email?: string; password?: string; displayName?: string } }>(
    '/auth/register',
    async (req, reply) => {
      const email = req.body?.email?.trim().toLowerCase() ?? '';
      const password = req.body?.password ?? '';
      const displayName = req.body?.displayName?.trim() || email.split('@')[0] || 'Apprenant';

      if (!EMAIL_RE.test(email)) throw httpError(400, 'Adresse e-mail invalide');
      if (password.length < MIN_PASSWORD) {
        throw httpError(400, `Mot de passe : ${MIN_PASSWORD} caractères minimum`);
      }

      const existing = queryOne<{ id: string }>(
        app.db,
        'SELECT id FROM users WHERE email = ?',
        email,
      );
      if (existing) throw httpError(409, 'Cette adresse est déjà utilisée');

      const id = newId();
      app.db
        .prepare(
          `INSERT INTO users (id, email, password_hash, display_name, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(id, email, hashPassword(password), displayName, new Date().toISOString());

      const row = queryOne<UserRow>(app.db, 'SELECT * FROM users WHERE id = ?', id);
      if (!row) throw httpError(500, 'Compte créé mais introuvable');

      return reply.status(201).send({
        token: signToken(id, app.jwtSecret),
        user: publicUser(row),
      });
    },
  );

  app.post<{ Body: { email?: string; password?: string } }>(
    '/auth/login',
    async (req) => {
      const email = req.body?.email?.trim().toLowerCase() ?? '';
      const password = req.body?.password ?? '';

      const row = queryOne<UserRow>(
        app.db,
        'SELECT * FROM users WHERE email = ?',
        email,
      );
      // Même message et même chemin qu'un mot de passe faux : ne pas révéler
      // quelles adresses existent.
      if (!row || !verifyPassword(password, row.password_hash)) {
        throw httpError(401, 'Identifiants incorrects');
      }

      return { token: signToken(row.id, app.jwtSecret), user: publicUser(row) };
    },
  );

  app.get('/auth/me', async (req) => {
    const userId = app.requireUser(req);
    const row = queryOne<UserRow>(app.db, 'SELECT * FROM users WHERE id = ?', userId);
    if (!row) throw httpError(404, 'Utilisateur introuvable');
    return { user: publicUser(row) };
  });
}
