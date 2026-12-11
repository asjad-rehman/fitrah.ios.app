import { Platform } from 'react-native';

/**
 * Sabilo "Illuminated Wayfinder" design tokens.
 * Warm ivory canvas paired with deep sanctuary forest hero surfaces, brushed gold
 * geometric accents (never small body text on ivory), and calm per-pathway tones.
 */
export const colors = {
  // Core surfaces
  canvas: '#F9F6EE',
  parchment: '#F2EBDC',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F2EA',

  // Primary sanctuary forest
  forest: '#143A30',
  forestMid: '#1E5244',
  forestDark: '#0D2922',
  forestHover: '#245B4B',
  forestSoft: '#E6F1EC',
  forestBorder: '#C3DDD2',

  // Brushed gold accents (dividers, medallions, badges — never small text on ivory)
  gold: '#C08631',
  goldDark: '#8F611E',
  goldLight: '#E8C584',
  goldSoft: '#FBF3E2',
  goldBorder: '#E5CFA3',

  // Distinct calm pathway tones
  teal: '#1D5361',
  tealDark: '#133A44',
  tealSoft: '#E8F3F5',
  tealBorder: '#BBD8DE',

  plum: '#4A3562',
  plumDark: '#332245',
  plumSoft: '#F2EDF8',
  plumBorder: '#D5C7E6',

  clay: '#9C4D31',
  claySoft: '#FAF0EB',
  clayBorder: '#E5C6B8',

  // Typography & neutrals
  ink: '#1A2723',
  inkOnDark: '#FAF7F0',
  muted: '#52625C',
  mutedOnDark: '#C6D9D2',
  border: '#DDD8CC',
  borderStrong: '#C5BEB0',

  // Semantic states
  error: '#A6342A',
  errorDark: '#7C231B',
  errorSoft: '#FCEEEB',
  focus: '#1F69BC',
  warning: '#754B12',
  warningSoft: '#FBF2E1',
  success: '#165E40',
  successDark: '#0E422C',
  successSoft: '#E4F4EC',
} as const;

export const stageAccents = [
  { bg: colors.forestSoft, border: colors.forestBorder, ink: colors.forest, dot: colors.forest },
  { bg: colors.tealSoft, border: colors.tealBorder, ink: colors.teal, dot: colors.teal },
  { bg: colors.goldSoft, border: colors.goldBorder, ink: colors.warning, dot: colors.gold },
  {
    bg: colors.forestSoft,
    border: colors.forestBorder,
    ink: colors.forestMid,
    dot: colors.forestMid,
  },
  { bg: colors.plumSoft, border: colors.plumBorder, ink: colors.plum, dot: colors.plum },
  { bg: colors.claySoft, border: colors.clayBorder, ink: colors.clay, dot: colors.clay },
] as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  control: 14,
  card: 22,
  pill: 999,
} as const;

export const fonts = {
  display: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia',
  }),
  body: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
} as const;

export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#143A30',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: { elevation: 2 },
    default: {},
  }),
  hero: Platform.select({
    ios: {
      shadowColor: '#0D2922',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
    },
    android: { elevation: 4 },
    default: {},
  }),
};
