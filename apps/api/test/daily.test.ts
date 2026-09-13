import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { DatabaseSync } from 'node:sqlite';
import { clampGoal, planDay } from '../src/lib/daily.ts';
import { migrate } from '../src/lib/db.ts';
import { buildApp } from '../src/server.ts';

describe('clampGoal', () => {
  it('garde un objectif raisonnable tel quel', () => {
    assert.equal(clampGoal(20), 20);
  });

  it('relève un objectif trop faible pour progresser', () => {
    assert.equal(clampGoal(1), 5);
  });

  it('plafonne un objectif intenable', () => {
    assert.equal(clampGoal(500), 50);
  });

  it('retombe sur la valeur par défaut pour une entrée absurde', () => {
    assert.equal(clampGoal(Number.NaN), 20);
  });
});

describe('planDay', () => {
  const ordered = ['a', 'b', 'c', 'd', 'e'];

  it('propose l’objectif entier au premier jour', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(),
      introducedToday: 0,
      goalWords: 3,
    });
    assert.deepEqual(plan.newLexemeIds, ['a', 'b', 'c']);
    assert.equal(plan.remaining, 3);
    assert.equal(plan.goalReached, false);
  });

  it('déduit ce qui a déjà été vu aujourd’hui', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(['a', 'b']),
      introducedToday: 2,
      goalWords: 3,
    });
    assert.deepEqual(plan.newLexemeIds, ['c']);
    assert.equal(plan.remaining, 1);
  });

  it('respecte l’ordre du parcours et saute les mots connus', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(['b']),
      introducedToday: 0,
      goalWords: 2,
    });
    assert.deepEqual(plan.newLexemeIds, ['a', 'c']);
  });

  it('ne propose plus rien une fois l’objectif atteint', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(['a', 'b', 'c']),
      introducedToday: 3,
      goalWords: 3,
    });
    assert.deepEqual(plan.newLexemeIds, []);
    assert.equal(plan.goalReached, true);
    assert.equal(plan.curriculumExhausted, false);
  });

  it('signale un lexique épuisé sans se plaindre', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(ordered),
      introducedToday: 0,
      goalWords: 20,
    });
    assert.deepEqual(plan.newLexemeIds, []);
    assert.equal(plan.curriculumExhausted, true);
  });

  it('ne renvoie jamais un reste négatif après une séance dépassée', () => {
    const plan = planDay({
      orderedLexemeIds: ordered,
      seen: new Set(),
      introducedToday: 9,
      goalWords: 5,
    });
    assert.equal(plan.remaining, 0);
    assert.deepEqual(plan.newLexemeIds, []);
  });
});

describe('séance quotidienne (API)', () => {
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
      payload: { email: 'jour@example.com', password: 'motdepasse1' },
    });
    token = res.json().token;
  });

  after(async () => {
    await app.close();
  });

  it('propose 20 mots par défaut, depuis le tout début du parcours', async () => {
    const res = await app.inject({ url: '/daily', headers: auth() });
    const body = res.json();

    assert.equal(body.goalWords, 20);
    assert.equal(body.introducedToday, 0);
    assert.equal(body.newWords.length, 20);
    // Le premier mot d'un débutant complet doit être une base, pas du lexique
    // professionnel.
    assert.equal(body.newWords[0].hanzi, '妈');
  });

  it('décompte les mots au fur et à mesure', async () => {
    const before = await app.inject({ url: '/daily', headers: auth() });
    const first = before.json().newWords[0];

    const learn = await app.inject({
      method: 'POST',
      url: '/daily/learn',
      headers: auth(),
      payload: { lexemeId: first.id },
    });
    assert.equal(learn.statusCode, 201);
    assert.equal(learn.json().introducedToday, 1);

    const after = await app.inject({ url: '/daily', headers: auth() });
    assert.equal(after.json().introducedToday, 1);
    assert.equal(after.json().remaining, 19);
    assert.notEqual(after.json().newWords[0].id, first.id);
  });

  it('ne compte pas deux fois le même mot', async () => {
    const plan = await app.inject({ url: '/daily', headers: auth() });
    const word = plan.json().newWords[0];

    await app.inject({
      method: 'POST',
      url: '/daily/learn',
      headers: auth(),
      payload: { lexemeId: word.id },
    });
    const second = await app.inject({
      method: 'POST',
      url: '/daily/learn',
      headers: auth(),
      payload: { lexemeId: word.id },
    });
    assert.equal(second.json().introducedToday, 2);
  });

  it('rend le mot révisable dans la foulée', async () => {
    const due = await app.inject({ url: '/review/due', headers: auth() });
    assert.ok(due.json().cards.length >= 2);
  });

  it('refuse un mot qui n’existe pas', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/daily/learn',
      headers: auth(),
      payload: { lexemeId: 'mot-imaginaire' },
    });
    assert.equal(res.statusCode, 400);
  });

  it('permet de changer d’objectif, dans des bornes tenables', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/daily/goal',
      headers: auth(),
      payload: { dailyGoalWords: 10 },
    });
    assert.equal(res.json().dailyGoalWords, 10);

    const plan = await app.inject({ url: '/daily', headers: auth() });
    assert.equal(plan.json().goalWords, 10);
    assert.equal(plan.json().newWords.length, 8, 'deux mots déjà vus aujourd’hui');

    const absurd = await app.inject({
      method: 'PATCH',
      url: '/daily/goal',
      headers: auth(),
      payload: { dailyGoalWords: 9999 },
    });
    assert.equal(absurd.json().dailyGoalWords, 50);
  });

  it('exige une authentification', async () => {
    assert.equal((await app.inject({ url: '/daily' })).statusCode, 401);
  });
});
