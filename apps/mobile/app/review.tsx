import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ProgressBar, RegisterChip } from '../src/components/ui';
import { Crane } from '../src/illustrations/Crane';
import { api, type DueCard } from '../src/lib/api';
import { useSession } from '../src/lib/session';
import { speak } from '../src/lib/speech';
import { light, palette, radius, spacing, type } from '../src/theme';

/**
 * Session de révision par répétition espacée.
 *
 * La carte se révèle sur demande, puis l'apprenant note lui-même sa difficulté.
 * L'auto-évaluation vaut mieux qu'un QCM ici : ce qu'on mesure est le rappel
 * en mémoire, pas la capacité à reconnaître la bonne option parmi quatre.
 */

const GRADES = [
  { grade: 'again', label: 'Oublié', color: palette.cinnabar },
  { grade: 'hard', label: 'Difficile', color: palette.gold },
  { grade: 'good', label: 'Su', color: palette.slate },
  { grade: 'easy', label: 'Facile', color: palette.jade },
] as const;

export default function ReviewScreen() {
  const { token } = useSession();
  const router = useRouter();

  const [cards, setCards] = useState<DueCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .dueCards(token)
      .then((r) => setCards(r.cards))
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Chargement impossible'),
      );
  }, [token]);

  const grade = useCallback(
    async (value: string) => {
      const card = cards?.[index];
      if (!card || !token) return;
      setRevealed(false);
      setIndex((i) => i + 1);
      try {
        await api.answerCard(token, card.cardId, value);
      } catch {
        // La planification est reprise au prochain chargement : ne pas bloquer
        // la session sur une carte non synchronisée.
      }
    },
    [cards, index, token],
  );

  if (error) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.message}>{error}</Text>
        <Button label="Retour" variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  if (!cards) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={palette.cinnabar} />
      </SafeAreaView>
    );
  }

  const card = cards[index];

  if (!card) {
    return (
      <SafeAreaView style={styles.centered}>
        <Crane size={130} mood="happy" />
        <Text style={styles.doneTitle}>
          {cards.length === 0 ? 'Rien à revoir pour l’instant' : '完成 ! Série terminée.'}
        </Text>
        <Text style={styles.message}>
          {cards.length === 0
            ? 'Terminez une leçon pour alimenter vos révisions.'
            : `${cards.length} mots revus. Les prochains reviendront au bon moment.`}
        </Text>
        <Button label="Revenir au parcours" onPress={() => router.replace('/')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressBar value={index / cards.length} color={palette.cinnabar} />
        </View>
        <Text style={styles.counter}>
          {index + 1}/{cards.length}
        </Text>
      </View>

      <Pressable
        style={styles.card}
        onPress={() => {
          speak(card.lexeme.hanzi);
          setRevealed(true);
        }}
      >
        <Text style={styles.hanzi}>{card.lexeme.hanzi}</Text>

        {revealed ? (
          <View style={styles.reveal}>
            <Text style={styles.pinyin}>{card.lexeme.pinyin}</Text>
            <Text style={styles.gloss}>{card.lexeme.fr}</Text>
            <RegisterChip register={card.lexeme.register} />
            {card.lexeme.note && <Text style={styles.note}>{card.lexeme.note}</Text>}
          </View>
        ) : (
          <Text style={styles.tapHint}>Touchez pour écouter et révéler</Text>
        )}
      </Pressable>

      {revealed && (
        <View style={styles.grades}>
          {GRADES.map((g) => (
            <Pressable
              key={g.grade}
              onPress={() => void grade(g.grade)}
              style={[styles.grade, { borderColor: g.color }]}
            >
              <Text style={[styles.gradeLabel, { color: g.color }]}>{g.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: light.bg },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: light.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  close: { fontSize: 20, color: light.textMuted },
  counter: { ...type.small, color: light.textMuted, minWidth: 38, textAlign: 'right' },
  card: {
    flex: 1,
    margin: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: light.surface,
    borderWidth: 1,
    borderColor: light.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  hanzi: { fontSize: 56, fontWeight: '500', color: light.text, letterSpacing: 4 },
  tapHint: { ...type.small, color: palette.slate, marginTop: spacing.lg },
  reveal: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  pinyin: { ...type.title, color: light.textMuted },
  gloss: { ...type.body, color: light.text, fontSize: 17 },
  note: {
    ...type.small,
    color: light.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: spacing.sm,
  },
  doneTitle: { ...type.title, color: light.text },
  message: { ...type.body, color: light.textMuted, textAlign: 'center' },
  grades: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  grade: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  gradeLabel: { ...type.small, fontWeight: '700' },
});
