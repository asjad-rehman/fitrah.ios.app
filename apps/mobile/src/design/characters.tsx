import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { useOutfit } from '../state/game-context';
import { useGuest } from '../state/guest-context';

export type CharacterName = 'fanoos' | 'jamal' | 'mishmish' | 'nahla' | 'nuqta';
export type Mood = 'idle' | 'happy' | 'thinking' | 'encouraging' | 'celebrating' | 'resting';

export const CHARACTERS: Record<CharacterName, { name: string; about: string }> = {
  fanoos: { name: 'Fanoos', about: 'A brass lantern who glows when you work something out.' },
  jamal: { name: 'Jamal', about: 'A patient camel who always packs one thing too many.' },
  mishmish: { name: 'Mishmish', about: 'A nosy, kind cat who falls asleep on the map.' },
  nahla: { name: 'Nahla', about: 'A very exact bee. She has counted everything here.' },
  nuqta: {
    name: 'Nuqta',
    about: 'A small, brave ladybug. She lands on the hard questions and stays a while.',
  },
};

const INK = '#23302C';
const GREEN = '#0B7A63';
const GREEN_DARK = '#075445';
const BRASS = '#F2AE1C';
const BRASS_DARK = '#B97A06';
const CORAL = '#E4604A';
const TAN = '#E3A868';

/** Eyes and mouth shared by the whole cast, so one mood reads the same on everyone. */
function Face({
  mood,
  x,
  y,
  gap,
  r,
  mouthY = 14,
  mouthX = 0,
  mouth = 11,
  blink,
  sleepy = false,
}: {
  mood: Mood;
  x: number;
  y: number;
  gap: number;
  r: number;
  mouthY?: number;
  mouthX?: number;
  mouth?: number;
  blink: boolean;
  sleepy?: boolean;
}) {
  const left = x - gap / 2;
  const right = x + gap / 2;
  const stroke = {
    stroke: INK,
    strokeWidth: r * 0.5,
    strokeLinecap: 'round' as const,
    fill: 'none',
  };
  const my = y + mouthY;
  const mx = x + mouthX;

  const eye = (cx: number, key: string) => {
    if (mood === 'celebrating') {
      return (
        <Path
          key={key}
          d={`M${cx - r} ${y + 2} Q${cx} ${y - r * 1.5} ${cx + r} ${y + 2}`}
          {...stroke}
        />
      );
    }
    if (mood === 'resting') {
      return (
        <Path key={key} d={`M${cx - r} ${y} Q${cx} ${y + r * 1.1} ${cx + r} ${y}`} {...stroke} />
      );
    }
    if (blink) return <Line key={key} x1={cx - r} y1={y} x2={cx + r} y2={y} {...stroke} />;
    const dx = mood === 'thinking' ? r * 0.35 : 0;
    const dy = mood === 'thinking' ? -r * 0.4 : 0;
    return (
      <G key={key}>
        <Ellipse cx={cx + dx} cy={y + dy} rx={r * 0.82} ry={r * 1.05} fill={INK} />
        <Circle cx={cx + dx + r * 0.28} cy={y + dy - r * 0.38} r={r * 0.3} fill="#FFFFFF" />
        {sleepy ? (
          <G>
            <Rect x={cx - r * 1.3} y={y - r * 1.4} width={r * 2.6} height={r * 1.15} fill={TAN} />
            <Line
              x1={cx - r * 1.1}
              y1={y - r * 0.28}
              x2={cx + r * 1.1}
              y2={y - r * 0.28}
              {...stroke}
            />
          </G>
        ) : null}
      </G>
    );
  };

  return (
    <G>
      {eye(left, 'l')}
      {eye(right, 'r')}
      {mood === 'encouraging' || mood === 'thinking' ? (
        <G>
          <Path
            d={`M${left - r} ${y - r * 1.9} Q${left} ${y - r * 2.5} ${left + r} ${y - r * 1.9}`}
            {...stroke}
            strokeWidth={r * 0.36}
          />
          <Path
            d={
              mood === 'thinking'
                ? `M${right - r} ${y - r * 2.3} L${right + r} ${y - r * 2.7}`
                : `M${right - r} ${y - r * 1.9} Q${right} ${y - r * 2.5} ${right + r} ${y - r * 1.9}`
            }
            {...stroke}
            strokeWidth={r * 0.36}
          />
        </G>
      ) : null}
      {mood === 'celebrating' || mood === 'encouraging' ? (
        <G>
          <Path
            d={`M${mx - mouth * 0.75} ${my - 2} H${mx + mouth * 0.75} Q${mx + mouth * 0.6} ${my + mouth * 0.85} ${mx} ${my + mouth * 0.85} Q${mx - mouth * 0.6} ${my + mouth * 0.85} ${mx - mouth * 0.75} ${my - 2} Z`}
            fill={INK}
          />
          <Ellipse
            cx={mx}
            cy={my + mouth * 0.52}
            rx={mouth * 0.36}
            ry={mouth * 0.24}
            fill={CORAL}
          />
        </G>
      ) : mood === 'resting' ? (
        <Ellipse cx={mx} cy={my + 1} rx={2.6} ry={2.2} fill={INK} />
      ) : mood === 'thinking' ? (
        <Path d={`M${mx - mouth * 0.4} ${my + 1} L${mx + mouth * 0.4} ${my - 1}`} {...stroke} />
      ) : (
        <Path
          d={`M${mx - mouth * 0.62} ${my - 1} Q${mx} ${my + (mood === 'happy' ? mouth * 0.85 : mouth * 0.5)} ${mx + mouth * 0.62} ${my - 1}`}
          {...stroke}
        />
      )}
      {mood === 'happy' || mood === 'celebrating' || mood === 'encouraging' ? (
        <G opacity={0.55}>
          <Ellipse cx={left - r * 1.1} cy={y + r * 1.5} rx={r * 0.8} ry={r * 0.5} fill={CORAL} />
          <Ellipse cx={right + r * 1.1} cy={y + r * 1.5} rx={r * 0.8} ry={r * 0.5} fill={CORAL} />
        </G>
      ) : null}
    </G>
  );
}

type Trim = { fill: string; edge: string };
type Drawing = (props: { mood: Mood; blink: boolean; trim?: Trim }) => ReactNode;

const arms = (mood: Mood, x: number, y: number, reach: number, color: string) => {
  const up = mood === 'celebrating';
  const wave = mood === 'encouraging';
  const arm = (side: 1 | -1, raised: boolean) => {
    const sx = 60 + side * x;
    const ex = sx + side * reach;
    const ey = raised ? y - 20 : y + 12;
    return (
      <G key={side}>
        <Path
          d={`M${sx} ${y} Q${sx + side * reach * 1.1} ${raised ? y - 4 : y} ${ex} ${ey}`}
          stroke={color}
          strokeWidth={5.5}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={ex} cy={ey} r={4.4} fill={color} />
      </G>
    );
  };
  return [arm(-1, up), arm(1, up || wave)];
};

const FLAME: Record<Mood, number> = {
  idle: 1,
  happy: 1.15,
  thinking: 0.9,
  encouraging: 1.15,
  celebrating: 1.4,
  resting: 0.65,
};

const Fanoos: Drawing = ({ mood, blink, trim }) => {
  const f = FLAME[mood];
  return (
    <G>
      {arms(mood, 38, 74, 12, BRASS_DARK)}
      <Circle cx={60} cy={12} r={7.5} fill="none" stroke={BRASS_DARK} strokeWidth={4.5} />
      <Rect x={37} y={112} width={15} height={11} rx={5} fill={BRASS_DARK} />
      <Rect x={68} y={112} width={15} height={11} rx={5} fill={BRASS_DARK} />
      <Path d="M32 46 H88 Q106 74 90 106 H30 Q14 74 32 46 Z" fill="#FFF1C4" />
      <Ellipse cx={60} cy={80} rx={34 * Math.min(f, 1.1)} ry={27} fill="#FFD45E" opacity={0.55} />
      <Path
        d="M40 48 Q27 76 38 105 M80 48 Q93 76 82 105"
        stroke={BRASS}
        strokeWidth={3.5}
        fill="none"
      />
      <Path
        d="M32 46 H88 Q106 74 90 106 H30 Q14 74 32 46 Z"
        fill="none"
        stroke={BRASS}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <G transform={`translate(60 104) scale(${f})`}>
        <Path
          d="M0 -20 C3 -13 10 -10 10 -5 A10 7 0 0 1 -10 -5 C-10 -10 -3 -13 0 -20 Z"
          fill="#FF9A1F"
        />
        <Path d="M0 -12 C2 -8 5 -7 5 -4 A5 4 0 0 1 -5 -4 C-5 -7 -2 -8 0 -12 Z" fill="#FFF3B8" />
      </G>
      <Path d="M33 41 Q35 17 60 17 Q85 17 87 41 Z" fill={trim?.fill ?? GREEN} />
      <Path
        d="M43 34 Q46 24 56 22"
        stroke="#FFFFFF"
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.45}
        fill="none"
      />
      <Rect x={25} y={38} width={70} height={11} rx={5.5} fill={trim?.edge ?? GREEN_DARK} />
      <Rect x={25} y={103} width={70} height={11} rx={5.5} fill={trim?.edge ?? GREEN_DARK} />
      <Face mood={mood} blink={blink} x={60} y={64} gap={27} r={6.6} mouthY={12} />
    </G>
  );
};

const TAN_DARK = '#B9783C';
const Jamal: Drawing = ({ mood, blink, trim }) => (
  <G>
    <Path
      d="M24 84 Q14 88 15 100"
      stroke={TAN_DARK}
      strokeWidth={4}
      strokeLinecap="round"
      fill="none"
    />
    {[34, 66].map((x) => (
      <Rect key={x} x={x} y={92} width={10} height={31} rx={5} fill={TAN_DARK} />
    ))}
    <Ellipse cx={46} cy={64} rx={18} ry={19} fill={TAN} />
    <Path d="M66 100 Q100 98 96 52 H77 Q80 74 58 78 Z" fill={TAN} />
    <Ellipse cx={51} cy={86} rx={32} ry={20} fill={TAN} />
    {[26, 56].map((x) => (
      <Rect key={x} x={x} y={94} width={11} height={30} rx={5.5} fill={TAN} />
    ))}
    <Path d="M30 60 Q46 50 62 62 L65 92 Q48 100 28 91 Z" fill={trim?.fill ?? CORAL} />
    <Path
      d="M30 76 L37 70 L44 77 L51 70 L58 77 L64 71"
      stroke="#FFD45E"
      strokeWidth={3}
      fill="none"
      strokeLinejoin="round"
    />
    {[31, 40, 49, 58].map((x, i) => (
      <Line
        key={x}
        x1={x}
        y1={93 + (i % 3)}
        x2={x}
        y2={101 + (i % 3)}
        stroke="#FFD45E"
        strokeWidth={3}
        strokeLinecap="round"
      />
    ))}
    <Ellipse cx={67} cy={24} rx={5} ry={9} fill={TAN_DARK} transform="rotate(-38 67 24)" />
    <Ellipse cx={103} cy={24} rx={5} ry={9} fill={TAN_DARK} transform="rotate(38 103 24)" />
    <Ellipse cx={85} cy={35} rx={22} ry={20} fill={TAN} />
    <Path d="M74 18 Q76 7 83 13 Q86 3 91 12 Q98 7 97 19 Q86 24 74 18 Z" fill={TAN_DARK} />
    <Ellipse cx={85} cy={49} rx={20} ry={13} fill="#F6D3A6" />
    <Ellipse cx={79} cy={44} rx={1.8} ry={2.4} fill={TAN_DARK} />
    <Ellipse cx={91} cy={44} rx={1.8} ry={2.4} fill={TAN_DARK} />
    <Face
      mood={mood}
      blink={blink}
      x={85}
      y={32}
      gap={21}
      r={5.4}
      mouthY={20}
      mouth={12}
      sleepy={mood === 'idle' || mood === 'happy'}
    />
  </G>
);

const APRICOT = '#FF9F55';
const APRICOT_DARK = '#E5742B';
const CREAM = '#FFF0DD';
const Mishmish: Drawing = ({ mood, blink, trim }) => (
  <G>
    <Path
      d="M84 114 Q112 112 108 88 Q105 76 96 82"
      stroke={APRICOT}
      strokeWidth={11}
      strokeLinecap="round"
      fill="none"
    />
    <Path
      d="M101 80 Q98 79 96 82"
      stroke={APRICOT_DARK}
      strokeWidth={11}
      strokeLinecap="round"
      fill="none"
    />
    <Path d="M32 123 Q28 82 60 80 Q92 82 88 123 Z" fill={APRICOT} />
    <Ellipse cx={60} cy={110} rx={17} ry={15} fill={CREAM} />
    {mood === 'celebrating' ? (
      <G>
        <Path
          d="M36 98 Q22 90 20 76 M84 98 Q98 90 100 74"
          stroke={APRICOT}
          strokeWidth={11}
          strokeLinecap="round"
          fill="none"
        />
      </G>
    ) : null}
    <Ellipse cx={47} cy={120} rx={11} ry={6} fill={CREAM} />
    <Ellipse cx={73} cy={120} rx={11} ry={6} fill={CREAM} />
    <Path
      d="M27 48 L25 14 Q42 18 52 30 Z M93 48 L95 14 Q78 18 68 30 Z"
      fill={APRICOT}
      strokeLinejoin="round"
    />
    <Path d="M32 36 L31 22 Q39 24 44 30 Z M88 36 L89 22 Q81 24 76 30 Z" fill="#F5796A" />
    <Ellipse cx={60} cy={54} rx={36} ry={30} fill={APRICOT} />
    <Path
      d="M60 26 V36 M50 28 L52 37 M70 28 L68 37"
      stroke={APRICOT_DARK}
      strokeWidth={4}
      strokeLinecap="round"
    />
    <Path
      d="M25 56 H34 M26 64 L35 62 M95 56 H86 M94 64 L85 62"
      stroke={APRICOT_DARK}
      strokeWidth={3.5}
      strokeLinecap="round"
    />
    <Ellipse cx={60} cy={67} rx={17} ry={12} fill={CREAM} />
    <Path
      d="M56 60 H64 L60 65 Z"
      fill="#D9523F"
      strokeLinejoin="round"
      stroke="#D9523F"
      strokeWidth={1.5}
    />
    <Path d="M34 84 Q60 98 86 84 L84 92 Q60 105 36 92 Z" fill={trim?.fill ?? '#1670B0'} />
    <Path d="M74 92 L82 110 L72 108 Z" fill={trim?.edge ?? '#0E4F7E'} />
    <Face mood={mood} blink={blink} x={60} y={52} gap={32} r={6.6} mouthY={18} mouth={10} />
  </G>
);

const STRIPE = '#4A3200';
const Nahla: Drawing = ({ mood, blink, trim }) => (
  <G>
    <Defs>
      <ClipPath id="nahla-body">
        <Ellipse cx={60} cy={76} rx={36} ry={34} />
      </ClipPath>
    </Defs>
    <Ellipse
      cx={25}
      cy={52}
      rx={23}
      ry={14}
      fill="#D6EFFF"
      stroke="#8CC8EE"
      strokeWidth={2.5}
      transform="rotate(32 25 52)"
    />
    <Ellipse
      cx={95}
      cy={52}
      rx={23}
      ry={14}
      fill="#D6EFFF"
      stroke="#8CC8EE"
      strokeWidth={2.5}
      transform="rotate(-32 95 52)"
    />
    <Path
      d="M54 107 L60 120 L66 107 Z"
      fill={STRIPE}
      strokeLinejoin="round"
      stroke={STRIPE}
      strokeWidth={2}
    />
    <Path
      d="M50 46 Q46 28 36 25 M70 46 Q74 28 84 25"
      stroke={STRIPE}
      strokeWidth={4}
      strokeLinecap="round"
      fill="none"
    />
    <Circle cx={35} cy={24} r={5} fill={STRIPE} />
    <Circle cx={85} cy={24} r={5} fill={STRIPE} />
    <Ellipse cx={60} cy={76} rx={36} ry={34} fill="#FFC93C" />
    <G clipPath="url(#nahla-body)">
      <Rect x={20} y={87} width={80} height={8} fill={STRIPE} />
      <Rect x={20} y={101} width={80} height={12} fill={STRIPE} />
    </G>
    {arms(mood, 33, 82, 10, STRIPE)}
    <Face mood={mood} blink={blink} x={60} y={65} gap={29} r={6} mouthY={15} mouth={10} />
    <Circle
      cx={45.5}
      cy={65}
      r={11.5}
      fill="none"
      stroke={trim?.fill ?? STRIPE}
      strokeWidth={2.8}
    />
    <Circle
      cx={74.5}
      cy={65}
      r={11.5}
      fill="none"
      stroke={trim?.fill ?? STRIPE}
      strokeWidth={2.8}
    />
    <Path d="M57 64 Q60 61 63 64" stroke={trim?.fill ?? STRIPE} strokeWidth={2.8} fill="none" />
  </G>
);

const SHELL = '#E8453C';
const SHELL_DARK = '#B8302A';
const CHAR = '#2E2826';
/** Nuqta ("dot"): a ladybug. Her flower takes an outfit's colours. */
const Nuqta: Drawing = ({ mood, blink, trim }) => (
  <G>
    {mood === 'celebrating' ? (
      <G>
        <Ellipse
          cx={20}
          cy={84}
          rx={21}
          ry={11}
          fill="#E3F4FF"
          stroke="#8CC8EE"
          strokeWidth={2.2}
          transform="rotate(28 20 84)"
        />
        <Ellipse
          cx={100}
          cy={84}
          rx={21}
          ry={11}
          fill="#E3F4FF"
          stroke="#8CC8EE"
          strokeWidth={2.2}
          transform="rotate(-28 100 84)"
        />
      </G>
    ) : null}
    <Path
      d="M51 26 Q46 12 36 10 M69 26 Q74 12 84 10"
      stroke={CHAR}
      strokeWidth={3.6}
      strokeLinecap="round"
      fill="none"
    />
    <Circle cx={35} cy={10} r={4.6} fill={CHAR} />
    <Circle cx={85} cy={10} r={4.6} fill={CHAR} />
    <Rect x={38} y={116} width={12} height={10} rx={5} fill={CHAR} />
    <Rect x={70} y={116} width={12} height={10} rx={5} fill={CHAR} />
    <Ellipse cx={60} cy={92} rx={38} ry={32} fill={SHELL} />
    {/* Everything sits inside the shell, so no clip mask is needed (masks fail on some devices). */}
    <G>
      <Path d="M22 92 A38 32 0 0 0 98 92 A38 20 0 0 1 22 92 Z" fill={SHELL_DARK} opacity={0.35} />
      {[
        [38, 86, 6.5],
        [82, 86, 6.5],
        [31, 104, 5],
        [89, 104, 5],
        [47, 114, 5.5],
        [73, 114, 5.5],
      ].map(([x, y, r]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={CHAR} />
      ))}
      <Path d="M60 64 V123" stroke={CHAR} strokeWidth={2.6} strokeLinecap="round" />
    </G>
    <Path
      d="M31 84 Q34 72 46 67"
      stroke="#FFFFFF"
      strokeWidth={4}
      strokeLinecap="round"
      opacity={0.4}
      fill="none"
    />
    {arms(mood, 36, 92, 10, CHAR)}
    <Circle cx={60} cy={47} r={28} fill={CHAR} />
    <Ellipse cx={60} cy={52} rx={22} ry={20} fill="#FFF0DD" />
    <G>
      {[0, 72, 144, 216, 288].map((a) => (
        <Circle
          key={a}
          cx={80 + 4.4 * Math.cos((a * Math.PI) / 180)}
          cy={27 + 4.4 * Math.sin((a * Math.PI) / 180)}
          r={3.7}
          fill={trim?.fill ?? '#FFC233'}
        />
      ))}
      <Circle cx={80} cy={27} r={2.7} fill={trim?.edge ?? '#E5742B'} />
    </G>
    <Face mood={mood} blink={blink} x={60} y={50} gap={20} r={5.4} mouthY={11} mouth={9} />
  </G>
);

const DRAWINGS: Record<CharacterName, Drawing> = {
  fanoos: Fanoos,
  jamal: Jamal,
  mishmish: Mishmish,
  nahla: Nahla,
  nuqta: Nuqta,
};

/**
 * The Sabilo cast. Original art: see docs/GAME_PLAN.md. They react to the learner and
 * never speak for a source, so keep them off Arabic, source and review panels.
 */
export function Character({
  name,
  mood = 'idle',
  size = 120,
  still = false,
  trim,
}: {
  name: CharacterName;
  mood?: Mood;
  size?: number;
  still?: boolean;
  /** Overrides what the character is wearing, for previews. */
  trim?: Trim;
}) {
  const { effectiveReduceMotion } = useGuest();
  const worn = useOutfit(name);
  const outfit = trim ?? worn;
  const calm = still || effectiveReduceMotion;
  const bob = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    bob.setValue(0);
    hop.setValue(0);
    if (calm) return;
    const ease = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const pace = name === 'nahla' ? 520 : mood === 'resting' ? 2200 : 1500;
    // A few breaths, then still: endless motion drains the battery and distracts.
    const loop = Animated.loop(Animated.sequence([ease(bob, 1, pace), ease(bob, 0, pace)]), {
      iterations: name === 'nahla' ? 12 : 5,
    });
    loop.start();
    const jump =
      mood === 'celebrating' || mood === 'happy'
        ? Animated.sequence([
            ease(hop, 1, 170),
            Animated.spring(hop, { toValue: 0, friction: 3.5, useNativeDriver: true }),
          ])
        : null;
    jump?.start();
    return () => {
      loop.stop();
      jump?.stop();
    };
  }, [name, mood, calm, bob, hop]);

  useEffect(() => {
    if (calm) return;
    let open: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      setBlink(true);
      open = setTimeout(() => setBlink(false), 130);
    }, 3700);
    return () => {
      clearInterval(timer);
      if (open) clearTimeout(open);
    };
  }, [calm]);

  const rise = name === 'nahla' ? size * 0.05 : size * 0.015;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size * (130 / 120), flexShrink: 0 }}
    >
      <Animated.View
        style={{
          transformOrigin: 'bottom',
          transform: [
            { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) },
            { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.2] }) },
            { scaleY: bob.interpolate({ inputRange: [0, 1], outputRange: [1, 1.018] }) },
            { rotate: mood === 'thinking' ? '-4deg' : '0deg' },
          ],
        }}
      >
        <Svg width={size} height={size * (130 / 120)} viewBox="0 0 120 130">
          {DRAWINGS[name]({ mood, blink, trim: outfit })}
        </Svg>
      </Animated.View>
    </View>
  );
}
