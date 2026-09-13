import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Accès aux données via `node:sqlite` (intégré à Node 22) : pas d'ORM, pas de
 * dépendance native à compiler. Le schéma tient en une poignée de tables, et le
 * SQL explicite se relit mieux qu'une couche d'abstraction pour ce volume.
 */

export type Db = DatabaseSync;

/** Valeurs acceptées comme paramètres liés par `node:sqlite`. */
type Param = null | number | bigint | string | Uint8Array;

/**
 * Lectures typées.
 *
 * `node:sqlite` renvoie des `Record<string, SQLOutputValue>` : sans ces deux
 * fonctions, chaque appel se termine par une conversion de type. Les concentrer
 * ici laisse une seule frontière non vérifiée, à la place d'une par requête.
 * Les écritures n'en ont pas besoin : `.run()` ne renvoie pas de lignes.
 */
export function queryOne<T>(db: Db, sql: string, ...params: Param[]): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined;
}

export function queryAll<T>(db: Db, sql: string, ...params: Param[]): T[] {
  return db.prepare(sql).all(...params) as T[];
}

const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    -- Jour calendaire (YYYY-MM-DD) de la dernière activité, pour la série.
    last_active_day TEXT,
    daily_goal_xp INTEGER NOT NULL DEFAULT 30
  );

  CREATE TABLE lesson_completions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    correct_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    xp_earned INTEGER NOT NULL,
    completed_at TEXT NOT NULL
  );
  CREATE INDEX idx_completions_user ON lesson_completions(user_id, lesson_id);

  CREATE TABLE cards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lexeme_id TEXT NOT NULL,
    due_at TEXT NOT NULL,
    interval_days REAL NOT NULL DEFAULT 0,
    ease REAL NOT NULL DEFAULT 2.5,
    reps INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TEXT,
    UNIQUE(user_id, lexeme_id)
  );
  CREATE INDEX idx_cards_due ON cards(user_id, due_at);

  CREATE TABLE review_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lexeme_id TEXT NOT NULL,
    grade TEXT NOT NULL,
    interval_days REAL NOT NULL,
    reviewed_at TEXT NOT NULL
  );
  CREATE INDEX idx_review_user ON review_log(user_id, reviewed_at);
  `,

  // 2 — objectif quotidien exprimé en mots nouveaux.
  //
  // L'objectif en XP ne dit rien à un débutant : « 30 XP » n'est pas un volume
  // d'apprentissage, « 20 mots » si. `created_at` sur les cartes permet de
  // compter les mots découverts aujourd'hui — la date d'échéance ne le peut
  // pas, elle bouge à chaque révision.
  `
  ALTER TABLE users ADD COLUMN daily_goal_words INTEGER NOT NULL DEFAULT 20;
  ALTER TABLE cards ADD COLUMN created_at TEXT NOT NULL DEFAULT '';
  UPDATE cards SET created_at = due_at WHERE created_at = '';
  CREATE INDEX idx_cards_created ON cards(user_id, created_at);
  `,
];

/** Applique les migrations manquantes ; idempotent. */
export function migrate(db: Db): void {
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');

  const row = queryOne<{ version: number }>(db, 'SELECT version FROM schema_version');
  let current = row?.version ?? 0;
  if (!row) db.prepare('INSERT INTO schema_version (version) VALUES (0)').run();

  while (current < MIGRATIONS.length) {
    db.exec(MIGRATIONS[current]!);
    current += 1;
    db.prepare('UPDATE schema_version SET version = ?').run(current);
  }
}

/** Racine du package, pour ne pas dépendre du répertoire d'où l'on lance. */
const PACKAGE_ROOT = resolve(fileURLToPath(import.meta.url), '../../..');

/**
 * Le chemin par défaut est résolu depuis le package, pas depuis `process.cwd()`.
 * Sinon `npm run seed` (cwd = apps/api) et un serveur lancé depuis la racine
 * ouvrent deux fichiers distincts, et le compte de démonstration semble absent.
 */
export function resolveDbPath(file?: string): string {
  const target = file ?? process.env.DATABASE_FILE ?? 'data/maijia.db';
  if (target === ':memory:') return target;
  return resolve(PACKAGE_ROOT, target);
}

export function openDb(file?: string): Db {
  const path = resolveDbPath(file);
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  migrate(db);
  return db;
}
