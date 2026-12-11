import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { OpenHand } from './hand';
import { LOOKS, SKIN, SKIN_DARK, type Wear } from './look';
import { joint, type XY } from './rig';

/** Head and shoulders facing the viewer, so the figure's right is on the viewer's left. */
export function FrontHead({ x, y, r, wear }: { x: number; y: number; r: number; wear: Wear }) {
  const look = LOOKS[wear];
  return wear === 'cap' ? (
    <G>
      <Ellipse cx={x - r} cy={y + r * 0.1} rx={r * 0.17} ry={r * 0.28} fill={SKIN_DARK} />
      <Ellipse cx={x + r} cy={y + r * 0.1} rx={r * 0.17} ry={r * 0.28} fill={SKIN_DARK} />
      <Ellipse cx={x} cy={y} rx={r * 0.95} ry={r * 1.08} fill={SKIN} />
      <Path
        d={`M${x - r} ${y - r * 0.28} Q${x - r * 0.98} ${y - r * 1.28} ${x} ${y - r * 1.28} Q${x + r * 0.98} ${y - r * 1.28} ${x + r} ${y - r * 0.28} Q${x} ${y - r * 0.56} ${x - r} ${y - r * 0.28} Z`}
        fill={look.head}
      />
      <Path
        d={`M${x - r} ${y - r * 0.28} Q${x} ${y - r * 0.56} ${x + r} ${y - r * 0.28}`}
        stroke={look.headDark}
        strokeWidth={r * 0.14}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  ) : (
    <G>
      <Path
        d={`M${x} ${y - r * 1.34} Q${x + r * 1.28} ${y - r * 1.3} ${x + r * 1.2} ${y + r * 0.2} Q${x + r * 1.3} ${y + r * 1.4} ${x + r * 1.5} ${y + r * 1.95} Q${x} ${y + r * 2.75} ${x - r * 1.5} ${y + r * 1.95} Q${x - r * 1.3} ${y + r * 1.4} ${x - r * 1.2} ${y + r * 0.2} Q${x - r * 1.28} ${y - r * 1.3} ${x} ${y - r * 1.34} Z`}
        fill={look.head}
      />
      <Ellipse cx={x} cy={y + r * 0.04} rx={r * 0.78} ry={r * 0.96} fill={SKIN} />
      <Path
        d={`M${x - r * 0.62} ${y + r * 1.12} Q${x} ${y + r * 1.62} ${x + r * 0.9} ${y + r * 1.5}`}
        stroke={look.headDark}
        strokeWidth={r * 0.09}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

export interface Hands {
  right: XY;
  left: XY;
  /** 1 shows open palms, 0 shows the hands laid flat. */
  palms: number;
}

export function FrontFigure({ hands, wear }: { hands: Hands; wear: Wear }) {
  const look = LOOKS[wear];
  const cx = 160;
  const arm = (side: -1 | 1, hand: XY) => {
    const shoulder: XY = [cx + side * 40, 126];
    const wrist: XY = [hand[0], hand[1] + 20 * hands.palms];
    // Raised arms point towards the viewer, so they look shorter. Of the two ways an
    // elbow could bend, it hangs outwards and down.
    const upper = 58 - 14 * hands.palms;
    const fore = 54 - 12 * hands.palms;
    const hang = ([ex, ey]: XY) => side * (ex - cx) + ey;
    const [a, b] = ([1, -1] as const).map((bend) => joint(shoulder, wrist, upper, fore, bend));
    const elbow = hang(a!) > hang(b!) ? a! : b!;
    const d = `M${shoulder[0]} ${shoulder[1]} L${elbow[0]} ${elbow[1]} L${wrist[0]} ${wrist[1]}`;
    return (
      <G>
        <Path
          d={d}
          stroke={look.clothDark}
          strokeWidth={29}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d={d}
          stroke={look.cloth}
          strokeWidth={24}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </G>
    );
  };
  const flat = (side: -1 | 1, [x, y]: XY, skin: string) => (
    <G>
      <Path
        d={`M${x} ${y} L${x - side * 25} ${y + 1}`}
        stroke={skin}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <Path
        d={`M${x - side * 14} ${y - 2} L${x - side * 27} ${y - 1.5} M${x - side * 14} ${y + 3} L${x - side * 26} ${y + 3.5}`}
        stroke={SKIN_DARK}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.6}
      />
    </G>
  );
  const open = hands.palms > 0.5;
  const scarf = wear === 'scarf';
  const head = <FrontHead x={cx} y={64} r={28} wear={wear} />;
  return (
    <G>
      <Path
        d="M112 240 L116 128 Q118 108 140 104 H180 Q202 108 204 128 L208 240 Z"
        fill={look.cloth}
      />
      {scarf ? null : (
        <G>
          <Rect x={150} y={84} width={20} height={24} rx={8} fill={SKIN_DARK} />
          <Path
            d="M146 103 L160 124 L174 103"
            stroke={look.clothDark}
            strokeWidth={4}
            fill="none"
          />
        </G>
      )}
      {open ? head : null}
      {arm(1, hands.left)}
      {open ? null : flat(1, hands.left, SKIN)}
      {arm(-1, hands.right)}
      {open ? (
        <G>
          <OpenHand x={hands.right[0]} y={hands.right[1]} scale={1.05} spread={0.35} />
          <OpenHand x={hands.left[0]} y={hands.left[1]} scale={1.05} spread={0.35} flip />
        </G>
      ) : (
        flat(-1, hands.right, SKIN)
      )}
      {open ? null : head}
    </G>
  );
}

/** Sitting, seen from behind, so right is on the right. `turn` runs from -1 (left) to 1. */
export function BackSitting({
  wear,
  turn,
  seat,
}: {
  wear: Wear;
  turn: number;
  /** On the left foot, or on the floor with the left foot out to the right. */
  seat: 'foot' | 'floor';
}) {
  const look = LOOKS[wear];
  const drop = seat === 'floor' ? 12 : 0;
  const x = 160;
  const y = 74 + drop;
  const r = 25;
  const side = turn < 0 ? -1 : 1;
  const amount = Math.abs(turn);
  return (
    <G>
      <Ellipse cx={x} cy={184 + drop * 0.4} rx={66} ry={20} fill={look.clothDark} />
      {seat === 'foot' ? (
        <G>
          <Ellipse cx={150} cy={199} rx={30} ry={9} fill={SKIN} />
          {[176, 181, 185].map((tx, i) => (
            <Circle key={tx} cx={tx} cy={196 + i * 2.4} r={3.6} fill={SKIN} />
          ))}
        </G>
      ) : (
        <G>
          <Ellipse cx={224} cy={203} rx={27} ry={8.5} fill={SKIN} />
          {[248, 252, 254].map((tx, i) => (
            <Circle key={tx} cx={tx} cy={199 + i * 2.6} r={3.6} fill={SKIN} />
          ))}
        </G>
      )}
      <G transform={seat === 'floor' ? 'translate(4 0)' : 'translate(0 0)'}>
        <Ellipse cx={206} cy={187} rx={10} ry={19} fill={SKIN} />
        <Path d="M198 206 H214" stroke={SKIN} strokeWidth={8} strokeLinecap="round" />
        <Path d="M199 178 Q206 172 213 178" stroke={SKIN_DARK} strokeWidth={1.6} fill="none" />
      </G>
      <Path
        d={`M${x - 44} ${192} Q${x - 52} ${150 + drop} ${x - 40} ${118 + drop} Q${x - 34} ${104 + drop} ${x} ${102 + drop} Q${x + 34} ${104 + drop} ${x + 40} ${118 + drop} Q${x + 52} ${150 + drop} ${x + 44} ${192} Q${x} 202 ${x - 44} 192 Z`}
        fill={look.cloth}
      />
      <Path
        d={`M${x - 33} ${124 + drop} Q${x - 42} ${150 + drop} ${x - 36} ${172 + drop} M${x + 33} ${124 + drop} Q${x + 42} ${150 + drop} ${x + 36} ${172 + drop}`}
        stroke={look.clothDark}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
      {wear === 'cap' ? (
        <G>
          <Rect x={x - 10} y={y + 14} width={20} height={20} rx={7} fill={SKIN_DARK} />
          <Circle cx={x} cy={y} r={r} fill={SKIN} />
          <Ellipse
            cx={x + side * r * (1 - amount * 0.85)}
            cy={y + 4}
            rx={3.6}
            ry={6}
            fill={SKIN_DARK}
          />
          <Ellipse
            cx={x - side * r * (1 - amount * 0.1)}
            cy={y + 4}
            rx={3.6 * (1 - amount)}
            ry={6}
            fill={SKIN_DARK}
          />
          <Ellipse
            cx={x + side * (r - 2 + amount * 4)}
            cy={y + 4}
            rx={amount * 5.4}
            ry={3.8}
            fill={SKIN}
          />
          <Path
            d={`M${x - r - 1} ${y - 3} Q${x - r} ${y - 30} ${x} ${y - 30} Q${x + r} ${y - 30} ${x + r + 1} ${y - 3} Q${x} ${y + 5} ${x - r - 1} ${y - 3} Z`}
            fill={look.head}
          />
          <Path
            d={`M${x - r - 1} ${y - 3} Q${x} ${y + 5} ${x + r + 1} ${y - 3}`}
            stroke={look.headDark}
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      ) : (
        <G>
          <Ellipse
            cx={x + side * (r - 6 + amount * 9)}
            cy={y + 2}
            rx={amount * 13}
            ry={18}
            fill={SKIN}
          />
          <Ellipse
            cx={x + side * (r + 5) * amount}
            cy={y + 5}
            rx={amount * 5}
            ry={3.6}
            fill={SKIN}
          />
          <Path
            d={`M${x} ${y - 32} Q${x + 31} ${y - 30} ${x + 29 - side * amount * (side > 0 ? 7 : 0)} ${y} Q${x + 30} ${y + 24} ${x + 42} ${y + 44} Q${x} ${y + 66} ${x - 42} ${y + 44} Q${x - 30} ${y + 24} ${x - 29 + amount * (side < 0 ? 7 : 0)} ${y} Q${x - 31} ${y - 30} ${x} ${y - 32} Z`}
            fill={look.head}
          />
        </G>
      )}
    </G>
  );
}
