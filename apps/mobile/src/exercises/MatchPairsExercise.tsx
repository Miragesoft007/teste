import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Lexeme, MatchPairs } from '@maijia/content';
import { light, palette, radius, spacing, type } from '../theme';
import { speak } from '../lib/speech';
import { shuffle } from './shuffle';

/**
 * Appariement hanzi ↔ français.
 *
 * Sert de révision de fin de leçon : l'apprenant revoit d'un coup tout le
 * lexique introduit, ce qu'un enchaînement de QCM ne donne jamais.
 */
export function MatchPairsExercise({
  exercise,
  lexemes,
  onAnswer,
}: {
  exercise: MatchPairs;
  lexemes: Lexeme[];
  onAnswer: (correct: boolean) => void;
}) {
  const [selectedHanzi, setSelectedHanzi] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState(false);
  const [wrongPair, setWrongPair] = useState<string | null>(null);

  const left = useMemo(() => shuffle(lexemes, `${exercise.id}-h`), [exercise.id, lexemes]);
  const right = useMemo(() => shuffle(lexemes, `${exercise.id}-f`), [exercise.id, lexemes]);

  const finish = (ids: string[]) => {
    if (ids.length !== lexemes.length) return;
    // Une seule erreur suffit à considérer l'appariement comme non acquis :
    // la répétition espacée se chargera de le ramener.
    onAnswer(!missed);
  };

  const pick = (lexemeId: string) => {
    if (!selectedHanzi) return;
    if (selectedHanzi === lexemeId) {
      const next = [...matched, lexemeId];
      setMatched(next);
      setSelectedHanzi(null);
      setWrongPair(null);
      finish(next);
    } else {
      setMissed(true);
      setWrongPair(lexemeId);
      setSelectedHanzi(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.prompt}>Associez chaque mot à sa traduction</Text>

      <View style={styles.columns}>
        <View style={styles.column}>
          {left.map((lexeme) => {
            const done = matched.includes(lexeme.id);
            const active = selectedHanzi === lexeme.id;
            return (
              <Pressable
                key={lexeme.id}
                disabled={done}
                onPress={() => {
                  setSelectedHanzi(lexeme.id);
                  setWrongPair(null);
                  speak(lexeme.hanzi);
                }}
                style={[styles.cell, active && styles.cellActive, done && styles.cellDone]}
              >
                <Text style={[styles.hanzi, done && styles.textDone]}>{lexeme.hanzi}</Text>
                <Text style={[styles.pinyin, done && styles.textDone]}>{lexeme.pinyin}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.column}>
          {right.map((lexeme) => {
            const done = matched.includes(lexeme.id);
            return (
              <Pressable
                key={lexeme.id}
                disabled={done}
                onPress={() => pick(lexeme.id)}
                style={[
                  styles.cell,
                  done && styles.cellDone,
                  wrongPair === lexeme.id && styles.cellWrong,
                ]}
              >
                <Text style={[styles.gloss, done && styles.textDone]}>{lexeme.fr}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.counter}>
        {matched.length} / {lexemes.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  prompt: { ...type.heading, color: light.textMuted, marginBottom: spacing.lg },
  columns: { flexDirection: 'row', gap: spacing.sm },
  column: { flex: 1, gap: spacing.sm },
  cell: {
    minHeight: 64,
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellActive: { borderColor: palette.slate, backgroundColor: '#EAF1F9' },
  cellDone: { borderColor: palette.jade, backgroundColor: '#EAF5F1', opacity: 0.55 },
  cellWrong: { borderColor: palette.cinnabar, backgroundColor: '#FBECE8' },
  hanzi: { fontSize: 22, fontWeight: '500', color: light.text },
  pinyin: { ...type.small, color: light.textMuted },
  gloss: { ...type.body, color: light.text, textAlign: 'center' },
  textDone: { color: palette.jade },
  counter: { ...type.small, color: light.textMuted, textAlign: 'center', marginTop: spacing.md },
});
