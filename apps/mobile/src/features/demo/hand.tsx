import { G, Path, Rect } from 'react-native-svg';
import { SKIN, SKIN_DARK } from './look';

/** An open hand with the fingers pointing up, thumb on the right. `x`, `y` is the palm. */
export function OpenHand({
  x,
  y,
  rotate = 0,
  scale = 1,
  flip = false,
  spread = 0,
  skin = SKIN,
  lines = true,
  sleeve,
}: {
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
  /** Puts the thumb on the left. */
  flip?: boolean;
  /** 0 keeps the fingers together, 1 opens them. */
  spread?: number;
  skin?: string;
  lines?: boolean;
  sleeve?: string;
}) {
  const fingers = [
    [-8.4, 15, -1],
    [-2.9, 18.5, -0.33],
    [2.8, 17.5, 0.33],
    [8.2, 13, 1],
  ] as const;
  return (
    <G
      transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -scale : scale} ${scale})`}
    >
      {sleeve ? <Rect x={-9} y={22} width={18} height={60} rx={5} fill={sleeve} /> : null}
      <Rect x={-7.5} y={6} width={15} height={22} rx={5} fill={skin} />
      <Path
        d="M9 4 Q17 -2 19 -9"
        stroke={skin}
        strokeWidth={6.6}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={-11.5} y={-9} width={23} height={22} rx={8} fill={skin} />
      {fingers.map(([fx, length, lean]) => (
        <G key={fx} transform={`rotate(${lean * spread * 11} ${fx} -4)`}>
          <Rect
            x={fx - 2.65}
            y={-6 - length}
            width={5.3}
            height={length + 6}
            rx={2.65}
            fill={skin}
          />
        </G>
      ))}
      {lines ? (
        <Path
          d="M-5.600 -6 V-10 M0 -6 V-11 M5.500 -6 V-10"
          stroke={SKIN_DARK}
          strokeWidth={0.9}
          strokeLinecap="round"
          opacity={0.6}
        />
      ) : null}
    </G>
  );
}

/** A hand seen from the side, cupped to carry water. */
export function CuppedHand({
  x,
  y,
  rotate = 0,
  water = 1,
  sleeve,
}: {
  x: number;
  y: number;
  rotate?: number;
  water?: number;
  sleeve: string;
}) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <Path d="M34 22 L96 74" stroke={sleeve} strokeWidth={26} strokeLinecap="round" />
      <Path d="M18 12 L40 28" stroke={SKIN} strokeWidth={17} strokeLinecap="round" />
      {water > 0.02 ? (
        <Path
          d="M-17 -4 Q0 -12 17 -4 Q10 10 -2 9 Q-13 8 -17 -4 Z"
          fill="#4BA9E3"
          opacity={Math.min(1, water)}
        />
      ) : null}
      <Path
        d="M-20 -4 Q-18 12 -2 14 Q14 15 22 6"
        stroke={SKIN}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M15 -5 Q21 0 22 7"
        stroke={SKIN_DARK}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

/** The right hand on the knee: the first finger rests (0) or points (1). */
export function PointingHand({
  x,
  y,
  point,
  sleeve,
  ring = false,
}: {
  x: number;
  y: number;
  point: number;
  sleeve: string;
  /** The thumb and middle finger make a circle. */
  ring?: boolean;
}) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M-74 -34 L-36 -16" stroke={sleeve} strokeWidth={32} strokeLinecap="round" />
      <Path d="M-40 -15 L-14 -8" stroke={SKIN} strokeWidth={21} strokeLinecap="round" />
      <G transform={`rotate(${34 - point * 42} 10 -11)`}>
        <Rect x={4} y={-16.5} width={50} height={11} rx={5.5} fill={SKIN} />
        <Rect x={46} y={-14.5} width={6.5} height={6} rx={3} fill="#EBC4A2" />
      </G>
      <Rect x={-24} y={-21} width={42} height={31} rx={13} fill={SKIN} />
      {[
        [6, -5],
        [4, 3],
        [0, 11],
      ].map(([fx, fy]) => (
        <Rect
          key={fy}
          x={fx}
          y={fy}
          width={20}
          height={10}
          rx={5}
          fill={SKIN}
          stroke={SKIN_DARK}
          strokeWidth={1.4}
        />
      ))}
      <Path
        d="M-12 6 Q-2 16 10 11"
        stroke={SKIN_DARK}
        strokeWidth={10.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M-12 6 Q-2 16 10 11"
        stroke={SKIN}
        strokeWidth={8}
        strokeLinecap="round"
        fill="none"
      />
      {ring ? (
        <G>
          <Path
            d="M14 4 Q34 -2 34 12 Q33 25 18 23 Q6 21 4 12"
            stroke={SKIN_DARK}
            strokeWidth={11.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M14 4 Q34 -2 34 12 Q33 25 18 23 Q6 21 4 12"
            stroke={SKIN}
            strokeWidth={9}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      ) : null}
    </G>
  );
}
