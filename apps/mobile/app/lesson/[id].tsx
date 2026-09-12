import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { lessonById, lexemeById, unitOfLesson } from '@maijia/content';
import { Button, ProgressBar, RegisterChip } from '../../src/components/ui';
import { ExerciseView } from '../../src/exercises';
import { Crane } from '../../src/illustrations/Crane';
import { api } from '../../src/lib/api';
import { useSession } from '../../src/lib/session';
import { light, palette, radius, spacing, type } from '../../src/theme';

/**
 * Lecteur de leçon.
 *
 * L'écran ne connaît pas les mécaniques d'exercice : il avance dans une liste
 * et compte les bonnes réponses. Les notes d'usage sont montrées après coup,
 * pas avant — les lire ne sert qu'une fois qu'on s'est trompé.
 */
export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token } = useSession();

  const lesson = useMemo(() => (id ? lessonById(id) : undefined), [id]);
  const unit = useMemo(() => (id ? unitOfLesson(id) : undefined), [id]);

  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<{ xpEarned: number; streak: number } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const accent = unit?.accent ?? palette.cinnabar;

  const finish = useCallback(
    async (finalCorrect: number) => {
      setFinished(true);
      if (!token || !lesson) return;
      try {
        const res = await api.completeLesson(
          token,
          lesson.id,
          finalCorrect,
          lesson.exercises.length,
        );
        setResult({ xpEarned: res.xpEarned, streak: res.streak });
      } catch (e) {
        // La leçon a bien été jouée : on l'affiche comme terminée et on dit que
        // seule la synchronisation a échoué, plutôt que de perdre le résultat.
        setSaveError(e instanceof Error ? e.message : 'Synchronisation impossible');
      }
    },
    [lesson, token],
  );

  if (!lesson) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.missing}>Leçon introuvable.</Text>
        <Button label="Retour" variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const exercise = lesson.exercises[index];
  const total = lesson.exercises.length;

  if (finished) {
    const ratio = total > 0 ? correct / total : 0;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.summary}>
          <Crane size={130} mood={ratio === 1 ? 'happy' : 'neutral'} />
          <Text style={styles.summaryTitle}>
            {ratio === 1 ? '很好 ! Sans faute.' : 'Leçon terminée'}
          </Text>
          <Text style={styles.summaryScore}>
            {correct} / {total} bonnes réponses
          </Text>

          {result && (
            <View style={styles.rewards}>
              <Reward value={`+${result.xpEarned}`} label="XP" color={palette.gold} />
              <Reward value={`${result.streak}`} label="jours de série" color={palette.cinnabar} />
            </View>
          )}
          {saveError && <Text style={styles.saveError}>{saveError}</Text>}

          {/* Récapitulatif du lexique, avec les notes d'usage */}
          <View style={styles.recap}>
            <Text style={styles.recapTitle}>Ce que vous venez de voir</Text>
            {lesson.lexemeIds.map((lexemeId) => {
              const lexeme = lexemeById.get(lexemeId);
              if (!lexeme) return null;
              return (
                <View key={lexeme.id} style={styles.recapRow}>
                  <View style={styles.recapHead}>
                    <Text style={styles.recapHanzi}>{lexeme.hanzi}</Text>
                    <RegisterChip register={lexeme.register} />
                  </View>
                  <Text style={styles.recapPinyin}>
                    {lexeme.pinyin} — {lexeme.fr}
                  </Text>
                  {lexeme.note && <Text style={styles.recapNote}>{lexeme.note}</Text>}
                </View>
              );
            })}
          </View>

          <Button
            label="Revenir au parcours"
            onPress={() => router.replace('/')}
            style={{ marginTop: spacing.lg, alignSelf: 'stretch' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!exercise) {
    void finish(correct);
    return <SafeAreaView style={styles.safe} />;
  }

  const advance = () => {
    setAnswered(null);
    if (index + 1 >= total) void finish(correct);
    else setIndex(index + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Barre de progression */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressBar value={index / total} color={accent} />
        </View>
        <Text style={styles.counter}>
          {index + 1}/{total}
        </Text>
      </View>

      <View style={styles.body}>
        <ExerciseView
          // Remonter le composant à chaque exercice : sans cela l'état interne
          // (option choisie, phrase en cours) survivrait d'un exercice à l'autre.
          key={exercise.id}
          exercise={exercise}
          lexemeById={(lexemeId) => lexemeById.get(lexemeId)}
          onAnswer={(isCorrect) => {
            setAnswered(isCorrect);
            if (isCorrect) setCorrect((c) => c + 1);
          }}
        />
      </View>

      {answered !== null && (
        <View
          style={[
            styles.verdictBar,
            { backgroundColor: answered ? '#EAF5F1' : '#FBECE8' },
          ]}
        >
          <Text
            style={[
              styles.verdictText,
              { color: answered ? palette.jade : palette.cinnabar },
            ]}
          >
            {answered ? '正确 · Correct' : '再试试 · À revoir'}
          </Text>
          <Button
            label={index + 1 >= total ? 'Terminer' : 'Continuer'}
            variant={answered ? 'success' : 'danger'}
            onPress={advance}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

function Reward({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.reward}>
      <Text style={[styles.rewardValue, { color }]}>{value}</Text>
      <Text style={styles.rewardLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: light.bg },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: light.bg,
  },
  missing: { ...type.body, color: light.textMuted },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  close: { fontSize: 20, color: light.textMuted },
  counter: { ...type.small, color: light.textMuted, minWidth: 38, textAlign: 'right' },
  body: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  verdictBar: {
    padding: spacing.md,
    gap: spacing.sm,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  verdictText: { ...type.heading },
  summary: { flex: 1, alignItems: 'center', padding: spacing.lg },
  summaryTitle: { ...type.title, color: light.text, marginTop: spacing.sm },
  summaryScore: { ...type.body, color: light.textMuted, marginTop: spacing.xs },
  rewards: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.lg },
  reward: { alignItems: 'center' },
  rewardValue: { fontSize: 26, fontWeight: '700' },
  rewardLabel: { ...type.small, color: light.textMuted },
  saveError: { ...type.small, color: palette.gold, marginTop: spacing.sm },
  recap: { alignSelf: 'stretch', marginTop: spacing.xl, gap: spacing.md },
  recapTitle: { ...type.caption, color: light.textMuted, textTransform: 'uppercase' },
  recapRow: {
    borderLeftWidth: 3,
    borderLeftColor: light.border,
    paddingLeft: spacing.md,
  },
  recapHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  recapHanzi: { fontSize: 22, fontWeight: '500', color: light.text },
  recapPinyin: { ...type.small, color: light.textMuted, marginTop: 2 },
  recapNote: { ...type.small, color: light.text, marginTop: spacing.xs, lineHeight: 19 },
});
