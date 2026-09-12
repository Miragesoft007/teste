import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BuildSentence } from '@maijia/content';
import { light, palette, radius, spacing, type } from '../theme';
import { speak } from '../lib/speech';
import { Button } from '../components/ui';
import { shuffle } from './shuffle';

/**
 * Reconstitution de phrase à partir d'une banque de segments.
 *
 * L'ordre des mots est l'autre grande difficulté du chinois pour un
 * francophone : compléments de temps et de lieu se placent avant le verbe, pas
 * après. Manipuler les segments l'ancre mieux qu'une règle énoncée.
 */
export function BuildSentenceExercise({
  exercise,
  onAnswer,
}: {
  exercise: BuildSentence;
  onAnswer: (correct: boolean) => void;
}) {
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const bank = useMemo(
    () => shuffle([...exercise.answer, ...exercise.distractors], exercise.id),
    [exercise.answer, exercise.distractors, exercise.id],
  );

  const attempt = chosen.map((i) => bank[i] as string);
  const correct =
    attempt.length === exercise.answer.length &&
    attempt.every((segment, i) => segment === exercise.answer[i]);

  return (
    <View style={styles.container}>
      <Text style={styles.prompt}>Traduisez en chinois</Text>
      <Text style={styles.source}>{exercise.prompt}</Text>

      {/* Ligne de réponse */}
      <View style={[styles.answerLine, checked && (correct ? styles.lineOk : styles.lineKo)]}>
        {attempt.length === 0 ? (
          <Text style={styles.placeholder}>Touchez les mots pour composer la phrase</Text>
        ) : (
          <View style={styles.tokens}>
            {chosen.map((bankIndex, position) => (
              <Pressable
                key={`${bankIndex}-${position}`}
                disabled={checked}
                onPress={() => setChosen((c) => c.filter((_, i) => i !== position))}
                style={styles.token}
              >
                <Text style={styles.tokenText}>{bank[bankIndex]}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Banque de mots */}
      <View style={styles.tokens}>
        {bank.map((segment, index) => {
          const used = chosen.includes(index);
          return (
            <Pressable
              key={`${segment}-${index}`}
              disabled={used || checked}
              onPress={() => setChosen((c) => [...c, index])}
              style={[styles.token, used && styles.tokenUsed]}
            >
              <Text style={[styles.tokenText, used && styles.tokenTextUsed]}>
                {segment}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        {checked ? (
          <View>
            <Text style={[styles.verdict, { color: correct ? palette.jade : palette.cinnabar }]}>
              {correct ? 'Exact' : 'La phrase attendue était :'}
            </Text>
            {!correct && (
              <Pressable onPress={() => speak(exercise.answer.join(''))}>
                <Text style={styles.solution}>{exercise.answer.join('')}</Text>
              </Pressable>
            )}
            <Text style={styles.pinyin}>{exercise.pinyin}</Text>
            <Text style={styles.gloss}>{exercise.fr}</Text>
          </View>
        ) : (
          <Button
            label="Vérifier"
            disabled={chosen.length === 0}
            onPress={() => {
              setChecked(true);
              speak(exercise.answer.join(''));
              onAnswer(correct);
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  prompt: { ...type.heading, color: light.textMuted },
  source: { ...type.title, color: light.text, marginTop: spacing.xs, marginBottom: spacing.lg },
  answerLine: {
    minHeight: 76,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: light.border,
    borderStyle: 'dashed',
    backgroundColor: light.surfaceRaised,
    padding: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  lineOk: { borderColor: palette.jade, borderStyle: 'solid' },
  lineKo: { borderColor: palette.cinnabar, borderStyle: 'solid' },
  placeholder: { ...type.small, color: light.textMuted, textAlign: 'center' },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  token: {
    backgroundColor: light.surface,
    borderWidth: 1.5,
    borderColor: light.border,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  tokenUsed: { backgroundColor: light.border, borderColor: light.border, opacity: 0.4 },
  tokenText: { fontSize: 21, fontWeight: '500', color: light.text },
  tokenTextUsed: { color: 'transparent' },
  footer: { marginTop: 'auto', paddingTop: spacing.lg },
  verdict: { ...type.heading },
  solution: { ...type.hanziSmall, color: light.text, marginTop: spacing.xs },
  pinyin: { ...type.body, color: light.textMuted, marginTop: spacing.xs },
  gloss: { ...type.small, color: light.textMuted },
});
