/**
 * Système visuel de Maijia.
 *
 * Le parti pris : une application que l'on peut ouvrir dans un hall d'aéroport
 * ou entre deux réunions sans avoir l'air de jouer. D'où l'encre profonde, le
 * papier chaud, et le cinabre — le rouge des sceaux — comme seul accent vif.
 * Les couleurs ludiques saturées sont écartées : elles décrédibilisent l'outil
 * auprès du public visé.
 */

export const palette = {
  ink: '#16202E',
  inkSoft: '#22303F',
  inkMuted: '#5B6B7C',

  paper: '#FBF7F0',
  paperWarm: '#F3EBDD',
  paperEdge: '#E2D6C3',

  /** Le rouge des sceaux et de la laque. Accent principal. */
  cinnabar: '#C8452F',
  cinnabarSoft: '#E27A62',

  jade: '#1F8A70',
  gold: '#C98A1B',
  slate: '#2F6FB5',

  success: '#1F8A70',
  danger: '#C8452F',

  white: '#FFFFFF',
} as const;

export const dark = {
  bg: palette.ink,
  surface: palette.inkSoft,
  surfaceRaised: '#2B3A4B',
  border: '#33445A',
  text: '#F2EDE4',
  textMuted: '#9BAABA',
} as const;

export const light = {
  bg: palette.paper,
  surface: palette.white,
  surfaceRaised: palette.paperWarm,
  border: palette.paperEdge,
  text: palette.ink,
  textMuted: palette.inkMuted,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
} as const;

export const type = {
  display: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.2 },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  caption: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.8 },
  /** Les hanzi ont besoin d'air : ils sont denses et lus caractère par caractère. */
  hanzi: { fontSize: 44, fontWeight: '500' as const, letterSpacing: 4 },
  hanziSmall: { fontSize: 26, fontWeight: '500' as const, letterSpacing: 2 },
} as const;

/** Ombre portée discrète, homogène entre iOS et Android. */
export const elevation = (level: 1 | 2 | 3) => ({
  shadowColor: palette.ink,
  shadowOpacity: 0.06 * level,
  shadowRadius: 4 * level,
  shadowOffset: { width: 0, height: level },
  elevation: level * 2,
});
