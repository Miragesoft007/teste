import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DialogueChoice } from '@maijia/content';
import { light, palette, radius, spacing, type } from '../theme';
import { speak } from '../lib/speech';
import { Crane } from '../illustrations/Crane';

/**
 * Mise en situation professionnelle — le cœur de ce qui distingue Maijia d'un
 * cours de langue généraliste.
 *
 * Les propositions sont toutes grammaticalement correctes : seule la
 * pragmatique les départage (registre, hiérarchie, face). L'explication est
 * affichée pour l'option choisie ET pour la bonne réponse, parce que comprendre
 * pourquoi sa propre réponse échoue vaut mieux que lire la solution.
 */
export function DialogueExercise({
  exercise,
  onAnswer,
}: {
  exercise: DialogueChoice;
  onAnswer: (correct: boolean) => void;
}) {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const picked = pickedIndex === null ? null : exercise.options[pickedIndex];
  const answer = exercise.options.find((o) => o.correct);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.situationRow}>
        <Crane size={52} mood="thinking" />
        <Text style={styles.situation}>{exercise.situation}</Text>
      </View>

      {/* Réplique de l'interlocuteur */}
      <Pressable onPress={() => speak(exercise.line.hanzi)} style={styles.bubble}>
        <Text style={styles.speaker}>{exercise.line.speaker}</Text>
        <Text style={styles.line}>{exercise.line.hanzi}</Text>
        <Text style={styles.linePinyin}>{exercise.line.pinyin}</Text>
        <Text style={styles.lineFr}>{exercise.line.fr}</Text>
      </Pressable>

      <Text style={styles.prompt}>Que répondez-vous ?</Text>

      <View style={styles.options}>
        {exercise.options.map((option, index) => {
          const reveal = pickedIndex !== null;
          const isPicked = pickedIndex === index;
          const show = reveal && (isPicked || option.correct);
          return (
            <Pressable
              key={option.hanzi}
              disabled={reveal}
              onPress={() => {
                setPickedIndex(index);
                speak(option.hanzi);
                onAnswer(option.correct);
              }}
              style={[
                styles.option,
                reveal && option.correct && styles.optionCorrect,
                reveal && isPicked && !option.correct && styles.optionWrong,
              ]}
            >
              <Text style={styles.optionHanzi}>{option.hanzi}</Text>
              <Text style={styles.optionPinyin}>{option.pinyin}</Text>
              <Text style={styles.optionFr}>{option.fr}</Text>

              {show && (
                <View
                  style={[
                    styles.why,
                    { borderLeftColor: option.correct ? palette.jade : palette.cinnabar },
                  ]}
                >
                  <Text style={styles.whyLabel}>
                    {option.correct ? 'Ce qui se dit' : 'Pourquoi ça passe mal'}
                  </Text>
                  <Text style={styles.whyText}>{option.why}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {picked && !picked.correct && answer && (
        <Text style={styles.footnote}>
          En contexte professionnel, la formulation attendue est « {answer.hanzi} ».
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: spacing.xl },
  situationRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  situation: { ...type.small, color: light.textMuted, flex: 1, lineHeight: 19 },
  bubble: {
    backgroundColor: palette.ink,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  speaker: { ...type.caption, color: palette.gold, marginBottom: spacing.xs },
  line: { fontSize: 24, fontWeight: '500', color: palette.white, letterSpacing: 1 },
  linePinyin: { ...type.small, color: '#9BAABA', marginTop: spacing.xs },
  lineFr: { ...type.small, color: '#7E8FA1', fontStyle: 'italic', marginTop: 2 },
  prompt: { ...type.heading, color: light.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  options: { gap: spacing.sm },
  option: {
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  optionCorrect: { borderColor: palette.jade, backgroundColor: '#EAF5F1' },
  optionWrong: { borderColor: palette.cinnabar, backgroundColor: '#FBECE8' },
  optionHanzi: { fontSize: 19, fontWeight: '500', color: light.text, letterSpacing: 0.5 },
  optionPinyin: { ...type.small, color: light.textMuted, marginTop: 2 },
  optionFr: { ...type.small, color: light.textMuted, fontStyle: 'italic' },
  why: {
    borderLeftWidth: 3,
    paddingLeft: spacing.sm,
    marginTop: spacing.sm,
  },
  whyLabel: { ...type.caption, color: light.textMuted, textTransform: 'uppercase' },
  whyText: { ...type.small, color: light.text, lineHeight: 19, marginTop: 2 },
  footnote: {
    ...type.small,
    color: light.textMuted,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
