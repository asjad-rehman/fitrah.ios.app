import type { ReactNode } from 'react';
import type { Wear } from './look';

export const SCHOOLS = {
  hanafi: 'Hanafi',
  maliki: 'Maliki',
  shafii: "Shafi'i",
  hanbali: 'Hanbali',
} as const;
export type School = keyof typeof SCHOOLS;

export const STAGE = { width: 320, height: 240, floor: 212 };

export interface SceneProps {
  /** Where the animation is, from 0 to 1. */
  t: number;
  /** Which repeat is playing, from 0. */
  loop: number;
  school: School;
  wear: Wear;
}
export interface Scene {
  seconds: number;
  /** How many times to play before resting. Washing steps count their repeats. */
  loops: number;
  /** A moment that explains the step on its own, for still pictures and reduced motion. */
  still: number;
  /** Shows a count of repeats, such as the three washes. */
  counted?: boolean;
  draw: (props: SceneProps) => ReactNode;
}
