import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { lexemes } from '@maijia/content';
import { Button, Card, ProgressBar } from '../src/components/ui';
import { api } from '../src/lib/api';
import { useSession } from '../src/lib/session';
import { light, palette, radius, spacing, type } from '../src/theme';

export default function ProfileScreen() {
  const { user, token, signOut } = useSession();
  const router = useRouter();

  const [stats, setStats] = useState<{
    perDay: Array<{ day: string; n: number }>;
    consolidated: number;
    totalCards: number;
  } | null>(null);

  useEffect(() => {
    if (!token) return;
    api.reviewStats(token).then(setStats).catch(() => setStats(null));
  }, [token]);

  const peak = Math.max(1, ...(stats?.perDay.map((d) => d.n) ?? [1]));

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.close}>←</Text>
          </Pressable>
          <Text style={styles.screenTitle}>Profil</Text>
        </View>

        <Text style={styles.name}>{user?.displayName}</Text>
        <Text style={styles.email}>{user?.email}</Text>

        <View style={styles.statRow}>
          <Stat value={String(user?.xp ?? 0)} label="XP total" color={palette.gold} />
          <Stat value={String(user?.streak ?? 0)} label="jours d’affilée" color={palette.cinnabar} />
          <Stat
            value={String(stats?.consolidated ?? 0)}
            label="mots acquis"
            color={palette.jade}
          />
        </View>

        {/* Couverture du lexique */}
        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Couverture du lexique</Text>
          <Text style={styles.blockValue}>
            {stats?.totalCards ?? 0} / {lexemes.length} mots rencontrés
          </Text>
          <ProgressBar
            value={(stats?.totalCards ?? 0) / lexemes.length}
            color={palette.jade}
          />
          <Text style={styles.blockNote}>
            Un mot est compté comme acquis quand son intervalle de révision
            dépasse une semaine.
          </Text>
        </Card>

        {/* Activité */}
        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Révisions des 30 derniers jours</Text>
          {stats && stats.perDay.length > 0 ? (
            <View style={styles.chart}>
              {stats.perDay.map((d) => (
                <View key={d.day} style={styles.barSlot}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: Math.max(3, (d.n / peak) * 72),
                        backgroundColor: palette.slate,
                      },
                    ]}
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.blockNote}>Pas encore de révision enregistrée.</Text>
          )}
        </Card>

        <Button
          label="Se déconnecter"
          variant="ghost"
          onPress={async () => {
            await signOut();
            router.replace('/login');
          }}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: light.bg },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  close: { fontSize: 22, color: light.textMuted },
  screenTitle: { ...type.heading, color: light.text },
  name: { ...type.display, color: light.text, marginTop: spacing.lg },
  email: { ...type.small, color: light.textMuted },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  stat: {
    flex: 1,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: light.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: { fontSize: 24, fontWeight: '700' },
  statLabel: { ...type.small, color: light.textMuted, textAlign: 'center' },
  block: { marginTop: spacing.md, gap: spacing.sm },
  blockTitle: { ...type.caption, color: light.textMuted, textTransform: 'uppercase' },
  blockValue: { ...type.heading, color: light.text },
  blockNote: { ...type.small, color: light.textMuted, lineHeight: 18 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 80 },
  barSlot: { flex: 1, justifyContent: 'flex-end' },
  bar: { borderRadius: 2 },
});
