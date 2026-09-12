import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../src/lib/db.ts';
import { buildApp } from '../src/server.ts';

let app: FastifyInstance;
let token: string;

const auth = () => ({ authorization: `Bearer ${token}` });

before(async () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  app = buildApp({ db, jwtSecret: 'test-secret' });
  await app.ready();

  const res = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email: 'Lea@Example.com', password: 'motdepasse1', displayName: 'Léa' },
  });
  token = res.json().token;
});

after(async () => {
  await app.close();
});

describe('démarrage', () => {
  it('refuse de démarrer en production avec le secret de développement', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const db = new DatabaseSync(':memory:');
      migrate(db);
      assert.throws(() => buildApp({ db }), /JWT_SECRET/);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});

describe('santé et contenu', () => {
  it('répond sur /health', async () => {
    const res = await app.inject({ url: '/health' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().status, 'ok');
  });

  it('expose les unités avec leur scène et leur accent', async () => {
    const res = await app.inject({ url: '/units' });
    const units = res.json();
    assert.ok(units.length >= 4);
    assert.ok(units[0].scene);
    assert.match(units[0].accent, /^#[0-9A-Fa-f]{6}$/);
  });

  it('renvoie 404 pour une leçon inconnue', async () => {
    const res = await app.inject({ url: '/lessons/nexiste-pas' });
    assert.equal(res.statusCode, 404);
  });
});

describe('authentification', () => {
  it('normalise l’adresse en minuscules', async () => {
    const res = await app.inject({ url: '/auth/me', headers: auth() });
    assert.equal(res.json().user.email, 'lea@example.com');
  });

  it('refuse un mot de passe trop court', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'x@example.com', password: 'court' },
    });
    assert.equal(res.statusCode, 400);
  });

  it('refuse une adresse déjà prise', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'lea@example.com', password: 'motdepasse1' },
    });
    assert.equal(res.statusCode, 409);
  });

  it('donne le même message pour un compte absent et un mot de passe faux', async () => {
    const unknown = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'personne@example.com', password: 'motdepasse1' },
    });
    const wrong = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'lea@example.com', password: 'mauvaispass' },
    });
    assert.equal(unknown.statusCode, 401);
    assert.equal(wrong.statusCode, 401);
    assert.equal(unknown.json().error, wrong.json().error);
  });

  it('rejette une route protégée sans jeton', async () => {
    assert.equal((await app.inject({ url: '/progress' })).statusCode, 401);
  });

  it('rejette un jeton falsifié', async () => {
    const res = await app.inject({
      url: '/progress',
      headers: { authorization: `Bearer ${token.slice(0, -3)}abc` },
    });
    assert.equal(res.statusCode, 401);
  });
});

describe('parcours et révisions', () => {
  it('crédite l’XP, la série et les cartes en fin de leçon', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/lessons/u1l1/complete',
      headers: auth(),
      payload: { correctCount: 7, totalCount: 7 },
    });

    assert.equal(res.statusCode, 201);
    const body = res.json();
    assert.equal(body.perfect, true);
    assert.equal(body.streak, 1);
    assert.ok(body.xpEarned > 20, 'le sans-faute doit dépasser l’XP de base');

    const due = await app.inject({ url: '/review/due', headers: auth() });
    assert.equal(due.json().cards.length, 4);
  });

  it('refuse un score incohérent', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/lessons/u1l1/complete',
      headers: auth(),
      payload: { correctCount: 99, totalCount: 7 },
    });
    assert.equal(res.statusCode, 400);
  });

  it('ne compte pas deux fois la série le même jour', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/lessons/u1l2/complete',
      headers: auth(),
      payload: { correctCount: 6, totalCount: 7 },
    });
    assert.equal(res.json().streak, 1);
  });

  it('replanifie une carte notée « good » à un jour', async () => {
    const due = await app.inject({ url: '/review/due', headers: auth() });
    const card = due.json().cards[0];

    const res = await app.inject({
      method: 'POST',
      url: '/review/answer',
      headers: auth(),
      payload: { cardId: card.cardId, grade: 'good' },
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.json().intervalDays, 1);
    assert.ok(new Date(res.json().dueAt) > new Date());
  });

  it('refuse une note inconnue', async () => {
    const due = await app.inject({ url: '/review/due', headers: auth() });
    const res = await app.inject({
      method: 'POST',
      url: '/review/answer',
      headers: auth(),
      payload: { cardId: due.json().cards[0].cardId, grade: 'parfait' },
    });
    assert.equal(res.statusCode, 400);
  });

  it('interdit de noter la carte d’un autre utilisateur', async () => {
    const other = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'autre@example.com', password: 'motdepasse1' },
    });
    const due = await app.inject({ url: '/review/due', headers: auth() });

    const res = await app.inject({
      method: 'POST',
      url: '/review/answer',
      headers: { authorization: `Bearer ${other.json().token}` },
      payload: { cardId: due.json().cards[0].cardId, grade: 'good' },
    });
    assert.equal(res.statusCode, 404);
  });

  it('résume la progression', async () => {
    const res = await app.inject({ url: '/progress', headers: auth() });
    const body = res.json();
    assert.ok(body.totalXp > 0);
    assert.equal(body.streak, 1);
    assert.ok(body.lessons.length >= 2);
  });
});
