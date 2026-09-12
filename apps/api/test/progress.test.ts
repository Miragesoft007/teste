import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayKey, lessonXp, nextStreak } from '../src/lib/progress.ts';

describe('dayKey', () => {
  it('formate le jour local en YYYY-MM-DD', () => {
    assert.equal(dayKey(new Date(2026, 2, 9, 23, 30)), '2026-03-09');
  });
});

describe('nextStreak', () => {
  it('démarre à 1 pour une première activité', () => {
    assert.equal(nextStreak(0, null, '2026-03-10'), 1);
  });

  it('incrémente après un jour consécutif', () => {
    assert.equal(nextStreak(4, '2026-03-09', '2026-03-10'), 5);
  });

  it('ne bouge pas pour une seconde leçon le même jour', () => {
    assert.equal(nextStreak(4, '2026-03-10', '2026-03-10'), 4);
  });

  it('repart de 1 après un jour manqué', () => {
    assert.equal(nextStreak(12, '2026-03-08', '2026-03-10'), 1);
  });

  it('franchit correctement un changement de mois', () => {
    assert.equal(nextStreak(3, '2026-02-28', '2026-03-01'), 4);
  });

  it('franchit correctement une année bissextile', () => {
    assert.equal(nextStreak(3, '2024-02-29', '2024-03-01'), 4);
  });
});

describe('lessonXp', () => {
  it('donne l’XP de base plus le bonus quand tout est juste', () => {
    assert.equal(lessonXp(20, 7, 7), 24);
  });

  it('rémunère un score partiel au prorata', () => {
    assert.equal(lessonXp(20, 5, 10), 10);
  });

  it('ne donne pas de bonus sur un score partiel', () => {
    assert.ok(lessonXp(20, 9, 10) < lessonXp(20, 10, 10));
  });

  it('renvoie zéro pour une leçon vide plutôt que NaN', () => {
    assert.equal(lessonXp(20, 0, 0), 0);
  });
});
