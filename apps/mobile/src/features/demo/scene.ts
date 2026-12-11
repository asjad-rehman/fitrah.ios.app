import type { ReactNode } from 'react';
import type { School } from '../../content/guides/practice';
import type { Wear } from './look';

export type { School };
export const SCHOOLS: Record<School, string> = {
  hanafi: 'Hanafi',
  maliki: 'Maliki',
  shafii: "Shafi'i",
  hanbali: 'Hanbali',
};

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
  /** Counts the repeats on screen, such as the three washes of each arm. */
  counted?: number;
  /** Everything that stays still. Drawn once, so a frame only repaints what moves. */
  back: ReactNode;
  draw: (props: SceneProps) => ReactNode;
}
