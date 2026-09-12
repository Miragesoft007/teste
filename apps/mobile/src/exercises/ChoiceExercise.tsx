import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ChooseHanzi, ChooseMeaning, Lexeme, ListenChoose } from '@maijia/content';
import { light, palette, radius, spacing, type } from '../theme';
import { speak } from '../lib/speech';
import { shuffle } from './shuffle';
import { Button } from '../components/ui';

type ChoiceKind = ChooseMeaning | ChooseHanzi | ListenChoose;

/**
 * QCM à trois formes : reconnaître le sens, reconnaître le caractère, ou
 * reconnaître à l'oreille. Le même composant les sert parce qu'ils ne diffèrent
 * que par ce qu'on montre en consigne.
 */
export function ChoiceExercise({
  exercise,
  lexeme,
  onAnswer,
}: {
  exercise: ChoiceKind;
  lexeme: Lexeme;
  onAnswer: (correct: boolean) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);

  const answer = exercise.kind === 'choose_meaning' ? lexeme.fr : lexeme.hanzi;
  const options = useMemo(
    () => shuffle([answer, ...exercise.distractors], exercise.id),
    [answer, exercise.distractors, exercise.id],
  );

  const prompt = {
    choose_meaning: 'Que signifie ce mot ?',
    choose_hanzi: 'Quel caractère correspond ?',
    listen_choose: 'Qu’entendez-vous ?',
  }[exercise.kind];

  return (
    <View style={styles.container}>
      <Text style={styles.prompt}>{prompt}</Text>

      {exercise.kind === 'choose_meaning' && (
        <Pressable onPress={() => speak(lexeme.hanzi)} style={styles.subject}>
          <Text style={styles.hanzi}>{lexeme.hanzi}</Text>
          <Text style={styles.pinyin}>{lexeme.pinyin}</Text>
          <Text style={styles.hint}>Touchez pour écouter</Text>
        </Pressable>
      )}

      {exercise.kind === 'choose_hanzi' && (
        <View style={styles.subject}>
          <Text style={styles.pinyinLarge}>{lexeme.pinyin}</Text>
          <Text style={styles.gloss}>{lexeme.fr}</Text>
        </View>
      )}

      {exercise.kind === 'listen_choose' && (
        <View style={styles.subject}>
          <Button label="🔊  Écouter" onPress={() => speak(lexeme.hanzi)} />
          <Button
            label="🐢  Plus lentement"
            variant="ghost"
            style={{ marginTop: spacing.sm }}
            onPress={() => speak(lexeme.hanzi, { slow: true })}
          />
        </View>
      )}

      <View style={styles.options}>
        {options.map((option) => {
          const isPicked = picked === option;
          const isAnswer = option === answer;
          const reveal = picked !== null;
          return (
            <Pressable
              key={option}
              disabled={reveal}
              onPress={() => {
                setPicked(option);
                if (exercise.kind !== 'choose_meaning') speak(lexeme.hanzi);
                onAnswer(option === answer);
              }}
              style={[
                styles.option,
                reveal && isAnswer && styles.optionCorrect,
                reveal && isPicked && !isAnswer && styles.optionWrong,
              ]}
            >
              <Text
                style={[
                  exercise.kind === 'choose_meaning'
                    ? styles.optionText
                    : styles.optionHanzi,
                  reveal && isAnswer && { color: palette.jade },
                  reveal && isPicked && !isAnswer && { color: palette.cinnabar },
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  prompt: { ...type.heading, color: light.textMuted, marginBottom: spacing.lg },
  subject: { alignItems: 'center', marginBottom: spacing.xl },
  hanzi: { ...type.hanzi, color: light.text },
  pinyin: { ...type.body, color: light.textMuted, marginTop: spacing.sm },
  pinyinLarge: { fontSize: 34, fontWeight: '600', color: light.text },
  gloss: { ...type.body, color: light.textMuted, marginTop: spacing.xs },
  hint: { ...type.small, color: palette.slate, marginTop: spacing.sm },
  options: { gap: spacing.sm },
  option: {
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  optionCorrect: { borderColor: palette.jade, backgroundColor: '#EAF5F1' },
  optionWrong: { borderColor: palette.cinnabar, backgroundColor: '#FBECE8' },
  optionText: { ...type.body, color: light.text, fontSize: 16 },
  optionHanzi: { ...type.hanziSmall, color: light.text },
});
