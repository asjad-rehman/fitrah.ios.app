import { Platform } from 'react-native';

/**
 * Sabilo design tokens derived from docs/DESIGN.md.
 * Gold (#B17B32) is used strictly for accents/dividers/badges — never small body text on ivory.
 */
export const colors = {
  canvas: '#F8F5ED',
  parchment: '#F1ECE0',
  surface: '#FFFFFF',
  forest: '#173D32',
  forestHover: '#245345',
  forestSoft: '#EAF1EE',
  gold: '#B17B32',
  goldSoft: '#F6EFE2',
  ink: '#1D2925',
  muted: '#52615B',
  border: '#D8E0D9',
  error: '#A4342A',
  errorSoft: '#FBECEB',
  focus: '#226BBD',
  warning: '#6E4814',
  warningSoft: '#F7EFE2',
  success: '#17543B',
  successSoft: '#E6F3EC',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  control: 12,
  card: 20,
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
