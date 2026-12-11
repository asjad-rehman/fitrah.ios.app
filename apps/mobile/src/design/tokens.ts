import { Platform } from 'react-native';

/**
 * Lantern Path design tokens. See "Mobile: Lantern Path" in docs/DESIGN.md.
 * Each hue has one meaning: forest = the path and main actions, gold = rewards,
 * teal = Wudu, plum = Ramadan, clay/error = try again.
 */
export const colors = {
  // Core surfaces
  canvas: '#F1F9F8',
  parchment: '#E4F3F0',
  surface: '#FFFFFF',
  surfaceMuted: '#E9F4F2',

  // Path
  forest: '#0B7A63',
  forestMid: '#0B7A63',
  forestDark: '#075445',
  forestHover: '#096B56',
  forestSoft: '#D9F2EB',
  forestBorder: '#A9DDCF',

  // Lantern light. Text on gold is goldInk, never white.
  gold: '#FFC233',
  goldDark: '#8A5A00',
  goldLight: '#FFF0C2',
  goldEdge: '#C98A00',
  goldInk: '#3D2A00',
  goldSoft: '#FFF3D1',
  goldBorder: '#F3D48A',

  // Wudu, Ramadan and try-again tones
  teal: '#1670B0',
  tealDark: '#0E4F7E',
  tealSoft: '#DDF0FC',
  tealBorder: '#A9D6F2',

  plum: '#6544C4',
  plumDark: '#472D92',
  plumSoft: '#EBE5FC',
  plumBorder: '#CDBFF5',

  clay: '#C8442E',
  claySoft: '#FFE6E0',
  clayBorder: '#F7BFB3',

  // Typography & neutrals
  ink: '#12332D',
  inkOnDark: '#FFFFFF',
  muted: '#4C6761',
  mutedOnDark: '#E6F7F2',
  border: '#CFE3DF',
  borderStrong: '#A8C7C1',

  // Semantic states
  error: '#C8442E',
  errorDark: '#932E1E',
  errorSoft: '#FFE6E0',
  focus: '#1F69BC',
  warning: '#6B4700',
  warningSoft: '#FFF3D1',
  success: '#0B7A63',
  successDark: '#075445',
  successSoft: '#D9F2EB',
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
  control: 18,
  card: 26,
  pill: 999,
} as const;

/**
 * Baloo Bhaijaan 2 is for headings, buttons and numbers only. Arabic passages and
 * body text stay in the system font. The weight is part of the family name, so do
 * not also set fontWeight with a display face.
 */
export const fonts = {
  display: 'BalooBhaijaan2_700Bold',
  displaySemi: 'BalooBhaijaan2_600SemiBold',
  /**
   * Arabic passages only. Left to the phone, the face changes with its language list: an
   * iPhone with Urdu on it sets the Quran in Nastaliq, with words lifted off the line.
   */
  arabic: 'Amiri_400Regular',
  body: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
} as const;

export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#075445',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: { elevation: 2 },
    default: {},
  }),
  hero: Platform.select({
    ios: {
      shadowColor: '#075445',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
    },
    android: { elevation: 4 },
    default: {},
  }),
};
