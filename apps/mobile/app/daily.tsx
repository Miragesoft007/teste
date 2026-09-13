import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Lexeme } from '@maijia/content';
import { Button, ProgressBar, RegisterChip } from '../src/components/ui';
import { shuffle } from '../src/exercises';
import { Crane } from '../src/illustrations/Crane';
import { api, type DailyPlan } from '../src/lib/api';
import { useSession } from '../src/lib/session';
import { speak } from '../src/lib/speech';
import { light, palette, radius, spacing, type } from '../src/theme';

/**
 * La séance du jour : découvrir N mots nouveaux, puis les reconnaître.
 *
 * Deux temps délibérément séparés. D'abord la présentation — on lit, on écoute,
 * on ne répond à rien : demander de deviner un mot jamais vu ne produit que de
 * la frustration. Ensuite seulement la vérification, sur ce même petit lot,
 * pendant que c'est encore frais.
 */
type Phase = 'learn' | 'check' | 'done';

export default function DailyScreen() {
  const { token } = useSession();
  const router = useRouter();

  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('learn');
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);

  useEffect(() => {
    if (!token) return;
    api
      .daily(token)
      .then((p) => {
        setPlan(p);
        if (p.newWords.length === 0) setPhase('done');
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Chargement impossible'),
      );
  }, [token]);

  const words = plan?.newWords ?? [];
  const word = words[index];

  const nextWord = useCallback(async () => {
    if (!word || !token) return;
    try {
      await api.learnWord(token, word.id);
    } catch {
      // La séance continue même sans réseau : le mot a été lu. Il sera
      // simplement reproposé demain plutôt que perdu.
    }
    if (index + 1 >= words.length) {
      setIndex(0);
      setPhase('check');
    } else {
      setIndex(index + 1);
    }
  }, [index, token, word, words.length]);

  if (error) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.message}>{error}</Text>
        <Button label="Retour" variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  if (!plan) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={palette.cinnabar} />
      </SafeAreaView>
    );
  }

  const total = words.length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressBar
            value={total === 0 ? 1 : (phase === 'check' ? index + total : index) / (total * 2)}
            color={palette.cinnabar}
          />
        </View>
        <Text style={styles.counter}>
          {phase === 'learn' ? 'découverte' : phase === 'check' ? 'contrôle' : ''}
        </Text>
      </View>

      {phase === 'learn' && word && (
        <NewWord
          word={word}
          position={index + 1}
          total={total}
          onNext={nextWord}
        />
      )}

      {phase === 'check' && (
        <CheckWord
          words={words}
          index={index}
          onAnswer={(ok) => {
            if (ok) setCorrect((c) => c + 1);
            if (index + 1 >= words.length) setPhase('done');
            else setIndex(index + 1);
          }}
        />
      )}

      {phase === 'done' && (
        <ScrollView contentContainerStyle={styles.summary}>
          <Crane size={130} mood="happy" />
          <Text style={styles.summaryTitle}>
            {total === 0 ? 'Objectif du jour atteint' : '今天完成 !'}
          </Text>
          <Text style={styles.message}>
            {total === 0
              ? plan.curriculumExhausted
                ? 'Vous avez parcouru tout le lexique disponible. Les révisions prennent le relais.'
                : `Vos ${plan.goalWords} mots sont faits. Revenez demain — ou continuez par une leçon.`
              : `${total} mots découverts, ${correct} reconnus du premier coup.`}
          </Text>

          {plan.dueCount > 0 && (
            <Button
              label={`Réviser ${plan.dueCount + total} mots`}
              onPress={() => router.replace('/review')}
              style={styles.action}
            />
          )}
          <Button
            label="Revenir au parcours"
            variant="ghost"
            onPress={() => router.replace('/')}
            style={styles.action}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

/** Présentation d'un mot nouveau : rien à deviner, tout est montré. */
function NewWord({
  word,
  position,
  total,
  onNext,
}: {
  word: Lexeme;
  position: number;
  total: number;
  onNext: () => void;
}) {
  // Prononcer le mot dès son apparition : l'association son-caractère se fait
  // au premier contact, pas après coup.
  useEffect(() => {
    speak(word.hanzi, { slow: true });
  }, [word.hanzi]);

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <Text style={styles.step}>
        Mot {position} sur {total}
      </Text>

      <Pressable onPress={() => speak(word.hanzi)} style={styles.wordCard}>
        <Text style={styles.hanzi}>{word.hanzi}</Text>
        <Text style={styles.pinyin}>{word.pinyin}</Text>
        <Text style={styles.gloss}>{word.fr}</Text>
        <View style={styles.chipRow}>
          <RegisterChip register={word.register} />
        </View>
        <Text style={styles.hint}>Touchez pour réécouter</Text>
      </Pressable>

      {word.note && (
        <View style={styles.note}>
          <Text style={styles.noteLabel}>À savoir</Text>
          <Text style={styles.noteText}>{word.note}</Text>
        </View>
      )}

      <Button label="J’ai compris" onPress={onNext} style={styles.action} />
      <Button
        label="🐢  Réécouter lentement"
        variant="ghost"
        onPress={() => speak(word.hanzi, { slow: true })}
        style={styles.action}
      />
    </ScrollView>
  );
}

/** Contrôle immédiat sur le lot qui vient d'être présenté. */
function CheckWord({
  words,
  index,
  onAnswer,
}: {
  words: Lexeme[];
  index: number;
  onAnswer: (correct: boolean) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const word = words[index];

  // Les leurres sont les autres mots du lot : ils viennent d'être vus, donc la
  // question porte bien sur la discrimination, pas sur la reconnaissance vague.
  const options = useMemo(() => {
    if (!word) return [];
    const others = words.filter((w) => w.id !== word.id).map((w) => w.fr);
    return shuffle([word.fr, ...shuffle(others, word.id).slice(0, 3)], `${word.id}-check`);
  }, [word, words]);

  useEffect(() => {
    setPicked(null);
  }, [index]);

  if (!word) return null;

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <Text style={styles.step}>
        Contrôle {index + 1} sur {words.length}
      </Text>

      <Pressable onPress={() => speak(word.hanzi)} style={styles.wordCard}>
        <Text style={styles.hanzi}>{word.hanzi}</Text>
        <Text style={styles.pinyin}>{word.pinyin}</Text>
      </Pressable>

      <View style={styles.options}>
        {options.map((option) => {
          const reveal = picked !== null;
          const isAnswer = option === word.fr;
          const isPicked = picked === option;
          return (
            <Pressable
              key={option}
              disabled={reveal}
              onPress={() => {
                setPicked(option);
                speak(word.hanzi);
              }}
              style={[
                styles.option,
                reveal && isAnswer && styles.optionCorrect,
                reveal && isPicked && !isAnswer && styles.optionWrong,
              ]}
            >
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          );
        })}
      </View>

      {picked !== null && (
        <Button
          label="Continuer"
          variant={picked === word.fr ? 'success' : 'danger'}
          onPress={() => onAnswer(picked === word.fr)}
          style={styles.action}
        />
      )}
    </ScrollView>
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
  counter: { ...type.small, color: light.textMuted, minWidth: 74, textAlign: 'right' },
  body: { padding: spacing.md, paddingBottom: spacing.xl },
  step: { ...type.caption, color: light.textMuted, textTransform: 'uppercase' },
  wordCard: {
    alignItems: 'center',
    backgroundColor: light.surface,
    borderWidth: 1,
    borderColor: light.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  hanzi: { fontSize: 60, fontWeight: '500', color: light.text, letterSpacing: 4 },
  pinyin: { ...type.title, color: palette.slate, marginTop: spacing.sm },
  gloss: { ...type.body, fontSize: 17, color: light.text, marginTop: spacing.xs },
  chipRow: { marginTop: spacing.sm },
  hint: { ...type.small, color: light.textMuted, marginTop: spacing.md },
  note: {
    borderLeftWidth: 3,
    borderLeftColor: palette.gold,
    paddingLeft: spacing.md,
    marginTop: spacing.lg,
  },
  noteLabel: { ...type.caption, color: palette.gold, textTransform: 'uppercase' },
  noteText: { ...type.small, color: light.text, lineHeight: 20, marginTop: spacing.xs },
  options: { gap: spacing.sm, marginTop: spacing.lg },
  option: {
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  optionCorrect: { borderColor: palette.jade, backgroundColor: '#EAF5F1' },
  optionWrong: { borderColor: palette.cinnabar, backgroundColor: '#FBECE8' },
  optionText: { ...type.body, fontSize: 16, color: light.text },
  action: { marginTop: spacing.md },
  summary: { alignItems: 'center', padding: spacing.lg },
  summaryTitle: { ...type.title, color: light.text, marginTop: spacing.sm },
  message: {
    ...type.body,
    color: light.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
