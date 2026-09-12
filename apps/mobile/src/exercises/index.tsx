import React from 'react';
import { Text } from 'react-native';
import type { Exercise, Lexeme } from '@maijia/content';
import { BuildSentenceExercise } from './BuildSentenceExercise';
import { ChoiceExercise } from './ChoiceExercise';
import { DialogueExercise } from './DialogueExercise';
import { MatchPairsExercise } from './MatchPairsExercise';
import { ToneExercise } from './ToneExercise';

export { shuffle } from './shuffle';

/**
 * Aiguille chaque type d'exercice vers son composant.
 *
 * `onAnswer` est appelé une fois par exercice, avec le verdict. La leçon ne
 * connaît donc pas les mécaniques : elle compte des bonnes réponses.
 */
export function ExerciseView({
  exercise,
  lexemeById,
  onAnswer,
}: {
  exercise: Exercise;
  lexemeById: (id: string) => Lexeme | undefined;
  onAnswer: (correct: boolean) => void;
}) {
  switch (exercise.kind) {
    case 'choose_meaning':
    case 'choose_hanzi':
    case 'listen_choose': {
      const lexeme = lexemeById(exercise.lexemeId);
      if (!lexeme) return <Missing id={exercise.lexemeId} />;
      return <ChoiceExercise exercise={exercise} lexeme={lexeme} onAnswer={onAnswer} />;
    }
    case 'tone_pick': {
      const lexeme = lexemeById(exercise.lexemeId);
      if (!lexeme) return <Missing id={exercise.lexemeId} />;
      return <ToneExercise exercise={exercise} lexeme={lexeme} onAnswer={onAnswer} />;
    }
    case 'match_pairs': {
      const lexemes = exercise.lexemeIds
        .map(lexemeById)
        .filter((l): l is Lexeme => l !== undefined);
      if (lexemes.length < 2) return <Missing id={exercise.lexemeIds.join(', ')} />;
      return (
        <MatchPairsExercise exercise={exercise} lexemes={lexemes} onAnswer={onAnswer} />
      );
    }
    case 'build_sentence':
      return <BuildSentenceExercise exercise={exercise} onAnswer={onAnswer} />;
    case 'dialogue_choice':
      return <DialogueExercise exercise={exercise} onAnswer={onAnswer} />;
  }
}

/**
 * Un lexème manquant signale un contenu incohérent — la validation côté serveur
 * l'empêche normalement, mais le client ne doit pas planter pour autant.
 */
function Missing({ id }: { id: string }) {
  return <Text>Contenu indisponible ({id})</Text>;
}
