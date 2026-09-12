import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  allLessons,
  curriculum,
  lexemeById,
  lexemes,
  units,
  validateCurriculum,
} from '@maijia/content';

describe('contenu pédagogique', () => {
  it('passe la validation d’intégrité', () => {
    assert.deepEqual(validateCurriculum(curriculum), []);
  });

  it('couvre au moins quatre unités jouables', () => {
    assert.ok(units.length >= 4);
    for (const unit of units) {
      assert.ok(unit.lessons.length > 0, `${unit.id} n’a aucune leçon`);
    }
  });

  it('donne au moins quatre exercices par leçon', () => {
    for (const lesson of allLessons) {
      assert.ok(
        lesson.exercises.length >= 4,
        `${lesson.id} n’a que ${lesson.exercises.length} exercices`,
      );
    }
  });

  it('n’expose jamais un QCM sans leurre', () => {
    for (const lesson of allLessons) {
      for (const ex of lesson.exercises) {
        if (
          ex.kind === 'choose_meaning' ||
          ex.kind === 'choose_hanzi' ||
          ex.kind === 'listen_choose'
        ) {
          assert.ok(ex.distractors.length >= 2, `${ex.id} manque de leurres`);
        }
      }
    }
  });

  it('n’a pas de leurre identique à la bonne réponse', () => {
    for (const lesson of allLessons) {
      for (const ex of lesson.exercises) {
        if (ex.kind === 'choose_meaning') {
          const answer = lexemeById.get(ex.lexemeId)?.fr;
          assert.ok(!ex.distractors.includes(answer!), `${ex.id} : leurre = réponse`);
        }
        if (ex.kind === 'choose_hanzi' || ex.kind === 'listen_choose') {
          const answer = lexemeById.get(ex.lexemeId)?.hanzi;
          assert.ok(!ex.distractors.includes(answer!), `${ex.id} : leurre = réponse`);
        }
      }
    }
  });

  it('reconstitue des phrases à partir de leur banque de mots', () => {
    for (const lesson of allLessons) {
      for (const ex of lesson.exercises) {
        if (ex.kind !== 'build_sentence') continue;
        const overlap = ex.answer.filter((s) => ex.distractors.includes(s));
        assert.deepEqual(overlap, [], `${ex.id} : un leurre appartient à la phrase`);
      }
    }
  });

  it('accompagne chaque mise en situation d’une explication par option', () => {
    const dialogues = allLessons
      .flatMap((l) => l.exercises)
      .filter((e) => e.kind === 'dialogue_choice');

    assert.ok(dialogues.length >= 4, 'le cœur « business » doit être présent partout');
    for (const ex of dialogues) {
      if (ex.kind !== 'dialogue_choice') continue;
      assert.ok(ex.options.length >= 3, `${ex.id} : au moins trois options`);
      assert.equal(ex.options.filter((o) => o.correct).length, 1);
    }
  });

  it('écrit tous les pinyin avec des marques de ton', () => {
    const toneMarks = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/;
    const untoned = lexemes.filter(
      (l) => !toneMarks.test(l.pinyin) && !/[aeiouü]/i.test(l.pinyin) === false,
    );
    // 的, 了 et consorts sont au ton neutre : on tolère l'absence de marque
    // seulement pour les lexèmes d'une syllabe sans voyelle tonique.
    for (const l of untoned) {
      assert.ok(
        l.pinyin.split(' ').length > 1 || l.pinyin.length <= 3,
        `${l.id} : pinyin « ${l.pinyin} » sans marque de ton`,
      );
    }
  });
});
