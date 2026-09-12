import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/ui';
import { Crane } from '../src/illustrations/Crane';
import { useSession } from '../src/lib/session';
import { light, palette, radius, spacing, type } from '../src/theme';

export default function LoginScreen() {
  const { signIn, signUp } = useSession();
  const router = useRouter();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signin') await signIn(email, password);
      else await signUp(email, password, displayName || undefined);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Crane size={110} mood="happy" />
            <Text style={styles.wordmark}>迈佳</Text>
            <Text style={styles.title}>Maijia</Text>
            <Text style={styles.tagline}>
              Le chinois des affaires — des mots, mais surtout les usages.
            </Text>
          </View>

          <View style={styles.form}>
            {mode === 'signup' && (
              <Field
                label="Prénom"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Comment vous appeler ?"
              />
            )}
            <Field
              label="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="vous@entreprise.com"
              keyboardType="email-address"
            />
            <Field
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              placeholder="8 caractères minimum"
              secureTextEntry
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <Button
              label={mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
              onPress={submit}
              loading={busy}
              disabled={!email || !password}
              style={{ marginTop: spacing.sm }}
            />

            <Pressable
              onPress={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
              }}
            >
              <Text style={styles.switch}>
                {mode === 'signin'
                  ? 'Pas encore de compte ? En créer un'
                  : 'J’ai déjà un compte'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...props
}: React.ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={light.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: light.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', paddingVertical: spacing.lg },
  wordmark: { fontSize: 40, fontWeight: '600', color: palette.cinnabar, letterSpacing: 6 },
  title: { ...type.title, color: light.text, marginTop: spacing.xs },
  tagline: {
    ...type.body,
    color: light.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    maxWidth: 300,
  },
  form: { marginTop: spacing.lg, gap: spacing.md },
  field: { gap: spacing.xs },
  label: { ...type.caption, color: light.textMuted, textTransform: 'uppercase' },
  input: {
    borderWidth: 1.5,
    borderColor: light.border,
    backgroundColor: light.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: light.text,
  },
  error: { ...type.small, color: palette.cinnabar },
  switch: {
    ...type.small,
    color: palette.slate,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
