/**
 * A small jointed figure for the practice demonstrations, seen from its right side and
 * facing right. Limbs keep their length: hips, hands and feet are placed, and the knees
 * and elbows are worked out. Units are stage units with y going up from the floor.
 */
export type XY = [number, number];

export interface Pose {
  hip: XY;
  /** Direction from hip to shoulders, in degrees. 90 is upright, 0 is bowed flat. */
  torso: number;
  /** Direction from the neck to the crown of the head. */
  head: number;
  ankle: XY;
  ball: XY;
  toe: XY;
  hand: XY;
  farHand: XY;
  /** Arm lengths, shortened when an arm points towards or away from the viewer. */
  upper: number;
  fore: number;
}

export const BODY = { shin: 46, thigh: 46, torso: 58, neck: 23, headR: 14.5, upper: 33, fore: 31 };

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (t: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, t));
export const ease = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const rad = (deg: number) => (deg * Math.PI) / 180;
export const along = ([x, y]: XY, deg: number, length: number): XY => [
  x + Math.cos(rad(deg)) * length,
  y + Math.sin(rad(deg)) * length,
];

/** The joint between two bones. `side` picks which way it bends. */
export function joint([ax, ay]: XY, [bx, by]: XY, first: number, second: number, side: 1 | -1): XY {
  const dx = bx - ax;
  const dy = by - ay;
  const reach = clamp(Math.hypot(dx, dy), Math.abs(first - second) + 0.01, first + second - 0.01);
  const base = Math.atan2(dy, dx);
  const cos = (first * first + reach * reach - second * second) / (2 * first * reach);
  const bend = Math.acos(clamp(cos, -1, 1)) * side;
  return [ax + Math.cos(base + bend) * first, ay + Math.sin(base + bend) * first];
}

const mixXY = (a: XY, b: XY, t: number): XY => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  hip: mixXY(a.hip, b.hip, t),
  torso: lerp(a.torso, b.torso, t),
  head: lerp(a.head, b.head, t),
  ankle: mixXY(a.ankle, b.ankle, t),
  ball: mixXY(a.ball, b.ball, t),
  toe: mixXY(a.toe, b.toe, t),
  hand: mixXY(a.hand, b.hand, t),
  farHand: mixXY(a.farHand, b.farHand, t),
  upper: lerp(a.upper, b.upper, t),
  fore: lerp(a.fore, b.fore, t),
});

/** Plays a list of [time, value] keys, easing between them. Times run from 0 to 1. */
export function keyed<T>(
  keys: readonly (readonly [number, T])[],
  t: number,
  mix: (a: T, b: T, t: number) => T,
): T {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i += 1) {
    const [end, to] = keys[i]!;
    const [start, from] = keys[i - 1]!;
    if (t <= end) return mix(from, to, ease((t - start) / (end - start || 1)));
  }
  return keys[keys.length - 1]![1];
}
export const track = (keys: readonly (readonly [number, number])[], t: number) =>
  keyed(keys, t, lerp);

/* Feet: flat while standing, up on bent toes (pointing to the qiblah) while down. */
const FLAT = { ankle: [0, 7], ball: [12, 2.5], toe: [18, 2] } satisfies Partial<Pose>;
const TUCKED = { ankle: [0, 15], ball: [-3, 3], toe: [5, 2] } satisfies Partial<Pose>;
const ARMS = { upper: BODY.upper, fore: BODY.fore };

const stand = (hand: XY): Pose => ({
  hip: [0, 98.9],
  torso: 90,
  head: 88,
  ...FLAT,
  hand,
  farHand: [hand[0] + 3, hand[1]],
  ...ARMS,
});

export const POSES = {
  sides: stand([3, 93]),
  belowNavel: stand([17, 106]),
  belowChest: stand([18, 127]),
  onChest: stand([18, 138]),
  raisedEars: stand([17, 170]),
  raisedShoulders: stand([20, 156]),
  bow: {
    hip: [-15, 97],
    torso: 1,
    head: -2,
    ...FLAT,
    hand: [-1, 55],
    farHand: [2, 55],
    ...ARMS,
  },
  /** Hands on the floor while the knees are still off it: how Malikis go down and get up. */
  handsFirst: {
    hip: [-4, 72],
    torso: -14,
    head: -20,
    ...FLAT,
    hand: [88, 5],
    farHand: [92, 6],
    ...ARMS,
  },
  kneel: {
    hip: [43, 59],
    torso: 84,
    head: 80,
    ...TUCKED,
    hand: [58, 62],
    farHand: [61, 62],
    ...ARMS,
  },
  /** Hands by the ears: al-Sarakhsi. */
  prostrateEars: {
    hip: [41, 58],
    torso: -30,
    head: -33,
    ...TUCKED,
    hand: [110, 5],
    farHand: [114, 6],
    upper: 16,
    fore: 36,
  },
  /** Hands level with the shoulders: al-Ghazali. */
  prostrateShoulders: {
    hip: [41, 58],
    torso: -30,
    head: -33,
    ...TUCKED,
    hand: [97, 5],
    farHand: [101, 6],
    upper: 15,
    fore: 27,
  },
  /** Kept close and low, as the Hanafi and Shafi'i manuals describe for women. */
  prostrateClose: {
    hip: [31, 54],
    torso: -27,
    head: -31,
    ...TUCKED,
    hand: [93, 5],
    farHand: [97, 6],
    upper: 17,
    fore: 24,
  },
  sit: {
    hip: [5, 33],
    torso: 88,
    head: 80,
    ...TUCKED,
    hand: [34, 33],
    farHand: [37, 33],
    ...ARMS,
  },
} as const satisfies Record<string, Pose>;

export interface Skeleton {
  hip: XY;
  shoulder: XY;
  head: XY;
  knee: XY;
  elbow: XY;
  farElbow: XY;
}
export function solve(p: Pose): Skeleton {
  const shoulder = along(p.hip, p.torso, BODY.torso);
  return {
    hip: p.hip,
    shoulder,
    head: along(shoulder, p.head, BODY.neck),
    knee: joint(p.hip, p.ankle, BODY.thigh, BODY.shin, 1),
    elbow: joint(shoulder, p.hand, p.upper, p.fore, -1),
    farElbow: joint(shoulder, p.farHand, p.upper, p.fore, -1),
  };
}
