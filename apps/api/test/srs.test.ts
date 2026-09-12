import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_EASE,
  gradeFromAnswer,
  newCard,
  schedule,
  type CardState,
} from '../src/lib/srs.ts';

const NOW = new Date('2026-03-01T10:00:00.000Z');
const daysBetween = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 86_400_000;

describe('schedule', () => {
  it('donne un premier intervalle d’un jour après une réussite', () => {
    const next = schedule(newCard(), 'good', NOW);
    assert.equal(next.intervalDays, 1);
    assert.equal(next.reps, 1);
    assert.equal(daysBetween(NOW, next.dueAt), 1);
  });

  it('suit les paliers 1 puis 3 jours avant de multiplier', () => {
    const first = schedule(newCard(), 'good', NOW);
    const second = schedule(first, 'good', NOW);
    assert.equal(second.intervalDays, 3);

    const third = schedule(second, 'good', NOW);
    assert.equal(third.intervalDays, Number((3 * DEFAULT_EASE).toFixed(2)));
  });

  it('ramène une carte ratée dans la session et compte un oubli', () => {
    const mature: CardState = { intervalDays: 30, ease: 2.5, reps: 6, lapses: 0 };
    const next = schedule(mature, 'again', NOW);

    assert.equal(next.intervalDays, 0);
    assert.equal(next.reps, 0);
    assert.equal(next.lapses, 1);
    assert.ok(next.dueAt.getTime() - NOW.getTime() < 3_600_000);
    assert.ok(next.ease < mature.ease);
  });

  it('ne descend jamais la facilité sous le plancher', () => {
    let state: CardState = newCard();
    for (let i = 0; i < 20; i += 1) state = schedule(state, 'again', NOW);
    assert.equal(state.ease, 1.3);
  });

  it('ne dépasse jamais le plafond de facilité', () => {
    let state: CardState = newCard();
    for (let i = 0; i < 20; i += 1) state = schedule(state, 'easy', NOW);
    assert.equal(state.ease, 2.8);
  });

  it('fait progresser une carte difficile au lieu de la figer', () => {
    const state: CardState = { intervalDays: 10, ease: 2.0, reps: 3, lapses: 1 };
    const next = schedule(state, 'hard', NOW);
    assert.ok(next.intervalDays > state.intervalDays);
    assert.ok(next.ease < state.ease);
  });

  it('récompense « facile » plus que « bien »', () => {
    const state: CardState = { intervalDays: 10, ease: 2.5, reps: 3, lapses: 0 };
    assert.ok(
      schedule(state, 'easy', NOW).intervalDays >
        schedule(state, 'good', NOW).intervalDays,
    );
  });

  it('plafonne l’intervalle à un an', () => {
    let state: CardState = { intervalDays: 300, ease: 2.8, reps: 10, lapses: 0 };
    for (let i = 0; i < 5; i += 1) state = schedule(state, 'easy', NOW);
    assert.equal(state.intervalDays, 365);
  });

  it('fait coïncider l’échéance avec l’intervalle calculé', () => {
    const state: CardState = { intervalDays: 8, ease: 2.3, reps: 4, lapses: 0 };
    const next = schedule(state, 'good', NOW);
    assert.equal(
      Number(daysBetween(NOW, next.dueAt).toFixed(2)),
      next.intervalDays,
    );
  });
});

describe('gradeFromAnswer', () => {
  it('traduit une erreur en « again »', () => {
    assert.equal(gradeFromAnswer(false, true), 'again');
  });

  it('distingue la réussite du premier coup d’une reprise', () => {
    assert.equal(gradeFromAnswer(true, true), 'good');
    assert.equal(gradeFromAnswer(true, false), 'hard');
  });
});
