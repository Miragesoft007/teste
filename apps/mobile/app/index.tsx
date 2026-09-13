import { Link, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { units } from '@maijia/content';
import { Card, Chip, ProgressBar } from '../src/components/ui';
import { Scene } from '../src/illustrations/Scene';
import { api, type DailyPlan, type Progress } from '../src/lib/api';
import { useSession } from '../src/lib/session';
import { elevation, light, palette, radius, spacing, type } from '../src/theme';

/**
 * Le parcours.
 *
 * Les unités viennent du contenu embarqué, pas du réseau : le parcours
 * s'affiche hors connexion et les leçons restent jouables. Seule la progression
 * (XP, série, cartes dues) est distante, et son absence dégrade l'écran sans le
 * bloquer.
 */
export default function PathScreen() {
  const { user, token, loading } = useSession();
  const router = useRouter();

  const [progress, setProgress] = useState<Progress | null>(null);
  const [daily, setDaily] = useState<DailyPlan | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [nextProgress, nextDaily] = await Promise.all([
        api.progress(token),
        api.daily(token),
      ]);
      setProgress(nextProgress);
      setDaily(nextDaily);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      if (!loading && !token) router.replace('/login');
      else void load();
    }, [load, loading, router, token]),
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={palette.cinnabar} />
      </SafeAreaView>
    );
  }

  const done = new Map(progress?.lessons.map((l) => [l.lessonId, l]) ?? []);
  // L'objectif s'exprime en mots, pas en XP : pour un débutant, « 20 mots » est
  // un engagement lisible là où « 30 XP » ne veut rien dire.
  const goalWords = daily?.goalWords ?? 20;
  const learnedToday = daily?.introducedToday ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        {/* En-tête */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>你好，{user?.displayName ?? ''}</Text>
            <Text style={styles.goalLabel}>
              Aujourd’hui · {learnedToday} / {goalWords} mots nouveaux
            </Text>
            <ProgressBar value={learnedToday / goalWords} color={palette.cinnabar} />
          </View>
          <Link href="/profile" asChild>
            <Pressable style={styles.streak}>
              <Text style={styles.streakValue}>{progress?.streak ?? 0}</Text>
              <Text style={styles.streakLabel}>jours</Text>
            </Pressable>
          </Link>
        </View>

        {offline && (
          <Text style={styles.offline}>
            Progression non synchronisée — les leçons restent jouables.
          </Text>
        )}

        {/* Séance du jour — point d'entrée principal */}
        <Link href="/daily" asChild>
          <Pressable>
            <Card style={styles.dailyCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dailyLabel}>Séance du jour</Text>
                <Text style={styles.dailyTitle}>
                  {daily?.goalReached
                    ? 'Objectif atteint'
                    : daily?.curriculumExhausted
                      ? 'Lexique terminé'
                      : `${daily?.remaining ?? goalWords} mots à découvrir`}
                </Text>
                <Text style={styles.dailySub}>
                  {daily?.goalReached
                    ? 'Revenez demain, ou enchaînez sur une leçon.'
                    : 'Une dizaine de minutes, tout est présenté avant d’être demandé.'}
                </Text>
              </View>
              <Text style={styles.dailyArrow}>→</Text>
            </Card>
          </Pressable>
        </Link>

        {/* Révisions dues */}
        {(progress?.dueCount ?? 0) > 0 && (
          <Link href="/review" asChild>
            <Pressable>
              <Card style={styles.reviewCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewTitle}>
                    {progress?.dueCount} mots à revoir
                  </Text>
                  <Text style={styles.reviewSub}>
                    Quelques minutes suffisent à les ancrer.
                  </Text>
                </View>
                <Text style={styles.reviewArrow}>→</Text>
              </Card>
            </Pressable>
          </Link>
        )}

        {/* Unités */}
        {units.map((unit) => {
          const completed = unit.lessons.filter((l) => done.has(l.id)).length;
          return (
            <View key={unit.id} style={styles.unit}>
              <View style={styles.scene}>
                <Scene scene={unit.scene} width={SCENE_WIDTH} />
              </View>

              <View style={styles.unitHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.unitZh, { color: unit.accent }]}>
                    {unit.titleZh}
                  </Text>
                  <Text style={styles.unitTitle}>{unit.title}</Text>
                  <Text style={styles.unitSub}>{unit.subtitle}</Text>
                </View>
                <Chip
                  label={`${completed}/${unit.lessons.length}`}
                  color={unit.accent}
                  filled={completed === unit.lessons.length}
                />
              </View>

              <View style={styles.lessons}>
                {unit.lessons.map((lesson) => {
                  const record = done.get(lesson.id);
                  return (
                    <Link key={lesson.id} href={`/lesson/${lesson.id}`} asChild>
                      <Pressable>
                        <Card style={styles.lessonCard}>
                          <View
                            style={[
                              styles.bullet,
                              {
                                borderColor: unit.accent,
                                backgroundColor: record ? unit.accent : 'transparent',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.bulletText,
                                { color: record ? palette.white : unit.accent },
                              ]}
                            >
                              {record ? '✓' : '·'}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.lessonTitle}>{lesson.title}</Text>
                            <Text style={styles.lessonSub}>{lesson.subtitle}</Text>
                          </View>
                          <Text style={styles.lessonXp}>+{lesson.xp}</Text>
                        </Card>
                      </Pressable>
                    </Link>
                  );
                })}
              </View>
            </View>
          );
        })}

        <Text style={styles.footer}>
          Plus d’unités arrivent : banquet d’affaires, déplacement professionnel.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const SCENE_WIDTH = 320;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: light.bg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: light.bg },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  hello: { ...type.title, color: light.text },
  goalLabel: { ...type.small, color: light.textMuted, marginVertical: spacing.xs },
  streak: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation(2),
  },
  streakValue: { fontSize: 22, fontWeight: '700', color: palette.gold },
  streakLabel: { fontSize: 10, color: '#9BAABA', letterSpacing: 0.5 },
  offline: {
    ...type.small,
    color: palette.gold,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: palette.cinnabar,
    borderColor: palette.cinnabar,
    marginBottom: spacing.sm,
    ...elevation(2),
  },
  dailyLabel: { ...type.caption, color: '#F6D9D2', textTransform: 'uppercase' },
  dailyTitle: { ...type.title, color: palette.white, marginTop: 2 },
  dailySub: { ...type.small, color: '#F3CFC6', marginTop: 4, lineHeight: 18 },
  dailyArrow: { fontSize: 24, color: palette.white },
  reviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.ink,
    borderColor: palette.ink,
    marginBottom: spacing.lg,
  },
  reviewTitle: { ...type.heading, color: palette.white },
  reviewSub: { ...type.small, color: '#9BAABA', marginTop: 2 },
  reviewArrow: { fontSize: 22, color: palette.gold },
  unit: { marginBottom: spacing.xl },
  scene: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignSelf: 'center',
    ...elevation(2),
  },
  unitHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  unitZh: { fontSize: 20, fontWeight: '600', letterSpacing: 2 },
  unitTitle: { ...type.heading, color: light.text },
  unitSub: { ...type.small, color: light.textMuted, marginTop: 2 },
  lessons: { gap: spacing.sm },
  lessonCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bullet: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletText: { fontSize: 15, fontWeight: '700' },
  lessonTitle: { ...type.body, fontWeight: '600', color: light.text },
  lessonSub: { ...type.small, color: light.textMuted },
  lessonXp: { ...type.small, fontWeight: '700', color: palette.gold },
  footer: {
    ...type.small,
    color: light.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
