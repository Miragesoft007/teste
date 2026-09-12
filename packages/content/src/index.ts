import { lexemeById, lexemes } from './lexemes';
import type { Curriculum, Exercise, Lesson, Unit } from './types';
import { units } from './units';

export * from './types';
export { lexemes, lexemeById } from './lexemes';
export { units } from './units';

export const curriculum: Curriculum = {
  version: '1.0.0',
  lexemes,
  units,
};

export const allLessons: Lesson[] = units.flatMap((u) => u.lessons);

export const unitOfLesson = (lessonId: string): Unit | undefined =>
  units.find((u) => u.lessons.some((l) => l.id === lessonId));

export const lessonById = (id: string): Lesson | undefined =>
  allLessons.find((l) => l.id === id);

/** Lexèmes référencés par un exercice, dans l'ordre d'apparition. */
export const lexemeIdsOf = (exercise: Exercise): string[] => {
  switch (exercise.kind) {
    case 'choose_meaning':
    case 'choose_hanzi':
    case 'listen_choose':
    case 'tone_pick':
      return [exercise.lexemeId];
    case 'match_pairs':
      return exercise.lexemeIds;
    case 'build_sentence':
    case 'dialogue_choice':
      return [];
  }
};

/**
 * Vérifie l'intégrité du contenu : toute référence de lexème doit exister,
 * tout identifiant doit être unique, toute mise en situation doit avoir
 * exactement une bonne réponse. Appelé par les tests et par le seed.
 */
export function validateCurriculum(c: Curriculum = curriculum): string[] {
  const errors: string[] = [];
  const known = new Set(c.lexemes.map((l) => l.id));

  const dupLexemes = c.lexemes
    .map((l) => l.id)
    .filter((id, i, arr) => arr.indexOf(id) !== i);
  for (const id of new Set(dupLexemes)) {
    errors.push(`lexème dupliqué : ${id}`);
  }

  const exerciseIds = new Set<string>();
  const lessonIds = new Set<string>();

  for (const unit of c.units) {
    for (const lesson of unit.lessons) {
      if (lessonIds.has(lesson.id)) {
        errors.push(`leçon dupliquée : ${lesson.id}`);
      }
      lessonIds.add(lesson.id);

      for (const id of lesson.lexemeIds) {
        if (!known.has(id)) {
          errors.push(`${lesson.id} introduit un lexème inconnu : ${id}`);
        }
      }

      for (const ex of lesson.exercises) {
        if (exerciseIds.has(ex.id)) {
          errors.push(`exercice dupliqué : ${ex.id}`);
        }
        exerciseIds.add(ex.id);

        for (const id of lexemeIdsOf(ex)) {
          if (!known.has(id)) {
            errors.push(`${ex.id} référence un lexème inconnu : ${id}`);
          }
        }

        if (ex.kind === 'dialogue_choice') {
          const correct = ex.options.filter((o) => o.correct).length;
          if (correct !== 1) {
            errors.push(
              `${ex.id} a ${correct} bonne(s) réponse(s), il en faut exactement une`,
            );
          }
          if (ex.options.some((o) => !o.why.trim())) {
            errors.push(`${ex.id} : chaque option doit expliquer son verdict`);
          }
        }

        if (ex.kind === 'tone_pick') {
          const lex = lexemeById.get(ex.lexemeId);
          if (lex && ex.syllableIndex >= lex.hanzi.length) {
            errors.push(
              `${ex.id} vise la syllabe ${ex.syllableIndex} de « ${lex.hanzi} » qui n'en a que ${lex.hanzi.length}`,
            );
          }
        }

        if (ex.kind === 'build_sentence' && ex.answer.length < 2) {
          errors.push(`${ex.id} : une phrase à reconstituer demande ≥ 2 segments`);
        }
      }
    }
  }

  return errors;
}
