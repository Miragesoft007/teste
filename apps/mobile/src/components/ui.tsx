import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { elevation, light, palette, radius, spacing, type } from '../theme';

/** Bouton principal de l'application. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'success';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const tone = {
    primary: palette.ink,
    danger: palette.cinnabar,
    success: palette.jade,
    ghost: 'transparent',
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive }}
      onPress={inactive ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: tone },
        variant === 'ghost' && styles.buttonGhost,
        inactive && styles.buttonDisabled,
        pressed && !inactive && styles.buttonPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'ghost' ? palette.ink : palette.white} />
      ) : (
        <Text
          style={[
            styles.buttonLabel,
            variant === 'ghost' && { color: palette.ink },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** Carte de contenu, surface blanche sur fond papier. */
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Jauge de progression horizontale. */
export function ProgressBar({
  value,
  color = palette.jade,
  height = 8,
}: {
  /** Entre 0 et 1 ; les valeurs hors bornes sont ramenées. */
  value: number;
  color?: string;
  height?: number;
}) {
  const ratio = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      style={[styles.track, { height, borderRadius: height / 2 }]}
    >
      <View
        style={{
          width: `${ratio * 100}%`,
          height: '100%',
          backgroundColor: color,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

/** Étiquette courte : registre, série, compteur. */
export function Chip({
  label,
  color = palette.inkMuted,
  filled,
}: {
  label: string;
  color?: string;
  filled?: boolean;
}) {
  return (
    <View
      style={[
        styles.chip,
        { borderColor: color },
        filled && { backgroundColor: color, borderColor: color },
      ]}
    >
      <Text style={[styles.chipLabel, { color: filled ? palette.white : color }]}>
        {label}
      </Text>
    </View>
  );
}

const REGISTER_LABEL = {
  neutral: 'courant',
  polite: 'poli',
  formal: 'formel',
} as const;

const REGISTER_COLOR = {
  neutral: palette.inkMuted,
  polite: palette.slate,
  formal: palette.cinnabar,
} as const;

/**
 * Marqueur de registre. En chinois des affaires, savoir qu'un mot est formel
 * compte autant que sa traduction — il est donc affiché partout où le mot l'est.
 */
export function RegisterChip({
  register,
}: {
  register: keyof typeof REGISTER_LABEL;
}) {
  return <Chip label={REGISTER_LABEL[register]} color={REGISTER_COLOR[register]} />;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    ...elevation(1),
  },
  buttonGhost: {
    borderWidth: 1.5,
    borderColor: light.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonPressed: { transform: [{ scale: 0.985 }], opacity: 0.92 },
  buttonLabel: {
    ...type.heading,
    color: palette.white,
  },
  card: {
    backgroundColor: light.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: light.border,
  },
  track: {
    width: '100%',
    backgroundColor: light.border,
    overflow: 'hidden',
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  chipLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
