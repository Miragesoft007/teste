import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Lexeme, Tone, TonePick } from '@maijia/content';
import { light, palette, radius, spacing, type } from '../theme';
import { speak } from '../lib/speech';

/**
 * Choix du ton.
 *
 * Le ton est la première cause d'incompréhension à l'oral et le point que les
 * apprenants francophones négligent le plus : il a donc son exercice dédié
 * plutôt que d'être noyé dans le pinyin d'un QCM.
 */

const TONES: Array<{ value: Tone; mark: string; name: string }> = [
  { value: 1, mark: 'ā', name: 'haut et plat' },
  { value: 2, mark: 'á', name: 'montant' },
  { value: 3, mark: 'ǎ', name: 'descendant-montant' },
  { value: 4, mark: 'à', name: 'descendant' },
  { value: 5, mark: 'a', name: 'neutre' },
];

export function ToneExercise({
  exercise,
  lexeme,
  onAnswer,
}: {
  exercise: TonePick;
  lexeme: Lexeme;
  onAnswer: (correct: boolean) => void;
}) {
  const [picked, setPicked] = useState<Tone | null>(null);
  const characters = [...lexeme.hanzi];
  const target = characters[exercise.syllableIndex] ?? lexeme.hanzi;

  return (
    <View style={styles.container}>
      <Text style={styles.prompt}>Quel est le ton de ce caractère ?</Text>

      <Pressable onPress={() => speak(lexeme.hanzi, { slow: true })} style={styles.subject}>
        <View style={styles.word}>
          {characters.map((char, index) => (
            <Text
              key={`${char}-${index}`}
              style={[
                styles.char,
                index === exercise.syllableIndex && styles.charTarget,
              ]}
            >
              {char}
            </Text>
          ))}
        </View>
        <Text style={styles.gloss}>{lexeme.fr}</Text>
        <Text style={styles.hint}>Touchez pour réécouter lentement</Text>
      </Pressable>

      <View style={styles.options}>
        {TONES.map((tone) => {
          const reveal = picked !== null;
          const isAnswer = tone.value === exercise.answer;
          const isPicked = picked === tone.value;
          return (
            <Pressable
              key={tone.value}
              disabled={reveal}
              onPress={() => {
                setPicked(tone.value);
                speak(target);
                onAnswer(tone.value === exercise.answer);
              }}
              style={[
                styles.option,
                reveal && isAnswer && styles.optionCorrect,
                reveal && isPicked && !isAnswer && styles.optionWrong,
              ]}
            >
              <Text style={styles.mark}>{tone.mark}</Text>
              <View style={styles.toneMeta}>
                <Text style={styles.toneNumber}>
                  {tone.value === 5 ? 'Ton neutre' : `${tone.value}ᵉ ton`}
                </Text>
                <Text style={styles.toneName}>{tone.name}</Text>
              </View>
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
  subject: { alignItems: 'center', marginBottom: spacing.lg },
  word: { flexDirection: 'row' },
  char: { ...type.hanzi, color: light.textMuted, opacity: 0.35 },
  charTarget: { color: light.text, opacity: 1 },
  gloss: { ...type.body, color: light.textMuted, marginTop: spacing.sm },
  hint: { ...type.small, color: palette.slate, marginTop: spacing.xs },
  options: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  optionCorrect: { borderColor: palette.jade, backgroundColor: '#EAF5F1' },
  optionWrong: { borderColor: palette.cinnabar, backgroundColor: '#FBECE8' },
  mark: { fontSize: 28, fontWeight: '600', color: light.text, width: 34, textAlign: 'center' },
  toneMeta: { flex: 1 },
  toneNumber: { ...type.body, fontWeight: '600', color: light.text },
  toneName: { ...type.small, color: light.textMuted },
});
