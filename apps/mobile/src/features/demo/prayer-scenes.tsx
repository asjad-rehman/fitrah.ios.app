import { Circle, ClipPath, Defs, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '../../design/tokens';
import { BackSitting, FrontFigure } from './front-figure';
import { PointingHand } from './hand';
import { GLOW, LOOKS, type Wear } from './look';
import { POSES, clamp, keyed, lerp, mixPose, solve, track, type Pose, type XY } from './rig';
import { STAGE, type Scene, type School } from './scene';
import { SideFigure } from './side-figure';

const HEELS = 104;

/** A quiet room: wall, arch, and a mat that runs towards the qiblah. */
export const room = (arrow = true) => (
  <G>
    <Rect width={320} height={240} fill="#E3F3EE" />
    <Path d="M206 212 V96 Q252 34 298 96 V212 Z" fill="#CDE7DF" />
    <Path d="M218 212 V102 Q252 54 286 102 V212 Z" fill="#DAEEE8" />
    <Rect y={212} width={320} height={28} fill="#C9DED7" />
    <Path d="M64 210 H278 L286 221 H56 Z" fill="#C8442E" />
    <Path d="M71 213 H272 L276 218 H66 Z" fill="none" stroke={GLOW} strokeWidth={1.8} />
    {arrow ? (
      <G>
        <Path
          d="M262 229.500 H294 M287 223.500 L294 229.500 L287 235.500"
          stroke="#075445"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <SvgText
          x={256}
          y={234}
          fontSize={13}
          fontFamily={fonts.display}
          fill="#075445"
          textAnchor="end"
        >
          Qiblah
        </SvgText>
      </G>
    ) : null}
  </G>
);

const side = (pose: Pose, wear: Wear) => (
  <SideFigure pose={pose} x={HEELS} floor={STAGE.floor} wear={wear} />
);
const play = (keys: readonly (readonly [number, Pose])[], t: number) => keyed(keys, t, mixPose);

/** What each manual describes. See content/guides/practice.ts and tools/rulings.json. */
const resting = (school: School, wear: Wear): Pose => {
  if (school === 'maliki') return POSES.sides;
  if (school === 'shafii') return POSES.belowChest;
  return school === 'hanafi' && wear === 'scarf' ? POSES.onChest : POSES.belowNavel;
};
const down = (school: School, wear: Wear): Pose => {
  if (wear === 'scarf') return POSES.prostrateClose;
  return school === 'hanafi' ? POSES.prostrateEars : POSES.prostrateShoulders;
};
/** Ears for Hanafi men. Everyone else raises to the shoulders. */
const toEars = (school: School, wear: Wear) => school === 'hanafi' && wear === 'cap';
/** Whether the hands go up again when bowing and rising. */
const raisesAgain = (school: School) => school === 'shafii' || school === 'hanbali';

/**
 * The last sitting of a two-unit prayer. Hanafi and Hanbali men sit on the left foot.
 * Both schools have women sit on the floor with the legs out to the right.
 */
const seatOf = (school: School, wear: Wear) =>
  (school === 'hanafi' || school === 'hanbali') && wear === 'cap' ? 'foot' : 'floor';

const ring = ([x, y]: XY, on: number, key: string) =>
  on > 0.02 ? (
    <G key={key} opacity={on}>
      <Circle cx={x} cy={y} r={lerp(13, 8, on)} fill={GLOW} opacity={0.35} />
      <Circle cx={x} cy={y} r={5.4} fill={GLOW} stroke="#FFFFFF" strokeWidth={2} />
    </G>
  ) : null;

/** A level line across the body, such as the navel or the shoulders. */
function Level({ y, label, on = 1 }: { y: number; label: string; on?: number }) {
  return (
    <G opacity={on}>
      <Path
        d={`M86 ${y} H246`}
        stroke="#3D2A00"
        strokeWidth={2}
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <Rect x={248} y={y - 12} width={68} height={24} rx={12} fill="#FFF3D1" />
      <SvgText
        x={282}
        y={y + 4.5}
        fontSize={13}
        fontFamily={fonts.display}
        fill="#3D2A00"
        textAnchor="middle"
      >
        {label}
      </SvgText>
    </G>
  );
}

const intend: Scene = {
  back: room(),
  seconds: 4,
  loops: 2,
  still: 0.6,
  draw: ({ t, wear }) => (
    <G>
      {side(POSES.sides, wear)}
      <Circle
        cx={HEELS + 6}
        cy={76}
        r={8 + 5 * Math.sin(t * Math.PI * 2)}
        fill={GLOW}
        opacity={0.75}
      />
      {[0, 1, 2].map((i) => {
        const at = clamp(t * 1.6 - i * 0.18);
        return (
          <Path
            key={i}
            d={`M${150 + i * 26} 70 l10 8 l-10 8`}
            stroke="#0B7A63"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={Math.sin(at * Math.PI)}
          />
        );
      })}
    </G>
  ),
};

const opening: Scene = {
  back: room(false),
  seconds: 4.5,
  loops: 3,
  still: 0.45,
  draw: ({ t, school, wear }) => {
    const ears = toEars(school, wear);
    const top = ears ? 86 : 112;
    const out = ears ? 50 : 62;
    const up = track(
      [
        [0.08, 0],
        [0.36, 1],
        [0.62, 1],
        [0.88, 0],
      ],
      t,
    );
    const y = lerp(206, top, up);
    const dx = lerp(58, out, up);
    return (
      <G>
        <FrontFigure
          wear={wear}
          hands={{ right: [160 - dx, y], left: [160 + dx, y], palms: up > 0.3 ? 1 : 0 }}
        />
        <Level y={ears ? 70 : 118} label={ears ? 'Ears' : 'Shoulders'} on={clamp(up * 2 - 1)} />
      </G>
    );
  },
};

const standing: Scene = {
  back: room(false),
  seconds: 5,
  loops: 2,
  still: 0.7,
  draw: ({ t, school, wear }) => {
    const set = track(
      [
        [0.05, 0],
        [0.4, 1],
      ],
      t,
    );
    const breath = Math.sin(t * Math.PI * 4) * 0.8;
    if (school === 'maliki')
      return (
        <G>
          <FrontFigure
            wear={wear}
            hands={{
              right: [lerp(134, 106, set), lerp(176, 250, set) + breath],
              left: [lerp(186, 214, set), lerp(176, 250, set) + breath],
              palms: 0,
            }}
          />
        </G>
      );
    const chest = school === 'hanafi' && wear === 'scarf';
    const y = (chest ? 150 : school === 'shafii' ? 164 : 206) + breath;
    return (
      <G>
        <FrontFigure
          wear={wear}
          hands={{
            right: [lerp(98, 152, set), lerp(214, y - 4, set)],
            left: [lerp(222, 172, set), lerp(214, y + 5, set)],
            palms: 0,
          }}
        />
        <Level y={190} label="Navel" on={clamp(set * 2 - 1)} />
      </G>
    );
  },
};

const bowing: Scene = {
  back: room(),
  seconds: 5.5,
  loops: 2,
  still: 0.65,
  draw: ({ t, school, wear }) => {
    const rest = resting(school, wear);
    const lift: (readonly [number, Pose])[] = raisesAgain(school)
      ? [
          [0.04, rest],
          [0.2, POSES.raisedShoulders],
          [0.26, POSES.raisedShoulders],
        ]
      : [[0.16, rest]];
    const pose = play([...lift, [0.52, POSES.bow], [0.98, POSES.bow]], t);
    const held = clamp((t - 0.55) * 8);
    return (
      <G>
        {side(pose, wear)}
        <G opacity={held}>
          <Path
            d="M70 92 H196"
            stroke="#3D2A00"
            strokeWidth={2}
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
          <Rect x={200} y={80} width={76} height={24} rx={12} fill="#FFF3D1" />
          <SvgText
            x={238}
            y={96.5}
            fontSize={13}
            fontFamily={fonts.display}
            fill="#3D2A00"
            textAnchor="middle"
          >
            Back level
          </SvgText>
        </G>
        {ring([HEELS - 1, STAGE.floor - 54], held, 'knee')}
      </G>
    );
  },
};

const rising: Scene = {
  back: room(),
  seconds: 4.5,
  loops: 2,
  still: 0.75,
  draw: ({ t, school, wear }) => {
    const after: (readonly [number, Pose])[] = raisesAgain(school)
      ? [
          [0.5, POSES.raisedShoulders],
          [0.6, POSES.raisedShoulders],
          [0.8, POSES.sides],
        ]
      : [[0.52, POSES.sides]];
    return (
      <G>
        {side(play([[0.12, POSES.bow], ...after, [1, POSES.sides]], t), wear)}
        <Path
          d={`M${HEELS - 44} 120 V58 M${HEELS - 53} 69 L${HEELS - 44} 58 L${HEELS - 35} 69`}
          stroke="#0B7A63"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={track(
            [
              [0.1, 0],
              [0.3, 1],
              [0.6, 1],
              [0.8, 0],
            ],
            t,
          )}
        />
      </G>
    );
  },
};

/** The seven points named in the hadith: forehead, hands, knees and toes. */
const points = (pose: Pose): [XY, string][] => {
  const at = ([x, y]: XY): XY => [HEELS + x, STAGE.floor - y];
  return [
    [at([pose.hip[0] + 5, 5]), 'knees'],
    [at([pose.hand[0], 5]), 'hands'],
    [at([solve(pose).head[0] + 4, 4]), 'forehead'],
    [at([3, 4]), 'toes'],
  ];
};

const prostrating: Scene = {
  back: room(),
  seconds: 7,
  loops: 2,
  still: 0.9,
  draw: ({ t, school, wear }) => {
    const floor = down(school, wear);
    const pose = play(
      [
        [0.06, POSES.sides],
        [0.28, school === 'maliki' ? POSES.handsFirst : POSES.kneel],
        [0.52, floor],
        [1, floor],
      ],
      t,
    );
    return (
      <G>
        {side(pose, wear)}
        {points(floor).map(([p, name], i) => {
          const order = school === 'maliki' ? [1, 0, 2, 3][i]! : i;
          return ring(p, clamp((t - 0.56 - order * 0.07) * 10), name);
        })}
      </G>
    );
  },
};

const sittingBetween: Scene = {
  back: room(),
  seconds: 4.5,
  loops: 2,
  still: 0.8,
  draw: ({ t, school, wear }) => (
    <G>
      {side(
        play(
          [
            [0.1, down(school, wear)],
            [0.5, POSES.sit],
            [1, POSES.sit],
          ],
          t,
        ),
        wear,
      )}
    </G>
  ),
};

const second: Scene = {
  back: room(),
  seconds: 5,
  loops: 2,
  still: 0.85,
  draw: ({ t, school, wear }) => {
    const floor = down(school, wear);
    return (
      <G>
        {side(
          play(
            [
              [0.08, POSES.sit],
              [0.45, floor],
              [1, floor],
            ],
            t,
          ),
          wear,
        )}
        {points(floor).map(([p, name]) => ring(p, clamp((t - 0.5) * 8), name))}
      </G>
    );
  },
};

const standingUp: Scene = {
  back: room(),
  seconds: 5,
  loops: 2,
  still: 0.95,
  draw: ({ t, school, wear }) => (
    <G>
      {side(
        play(
          school === 'shafii'
            ? [
                [0.06, down(school, wear)],
                [0.28, POSES.sit],
                [0.4, POSES.sit],
                [0.6, POSES.kneel],
                [0.84, resting(school, wear)],
              ]
            : [
                [0.1, down(school, wear)],
                [0.42, school === 'maliki' ? POSES.handsFirst : POSES.kneel],
                [0.74, resting(school, wear)],
              ],
          t,
        ),
        wear,
      )}
    </G>
  ),
};

const finalSitting: Scene = {
  back: (
    <G>
      <Rect width={320} height={240} fill="#E3F3EE" />
      <Path d="M0 208 H320 V240 H0 Z" fill="#C8442E" />
      <Path d="M0 214 H320" stroke={GLOW} strokeWidth={2} />
    </G>
  ),
  seconds: 6,
  loops: 3,
  still: 0.55,
  draw: ({ t, school, wear }) => {
    const seat = seatOf(school, wear);
    // Hanafis raise the finger at "there is no god" and lower it at "but God".
    const point = track(
      school === 'hanafi'
        ? [
            [0.3, 0],
            [0.45, 1],
            [0.62, 1],
            [0.78, 0],
          ]
        : [
            [0.3, 0],
            [0.45, 1],
            [1, 1],
          ],
      t,
    );
    return (
      <G>
        <G transform="translate(-72 14)">
          <BackSitting wear={wear} turn={0} seat={seat} />
        </G>
        {/* A close-up of the right hand, kept inside its own frame. */}
        <Defs>
          <ClipPath id="finger-close-up">
            <Rect x={172} y={14} width={140} height={212} rx={22} />
          </ClipPath>
        </Defs>
        <Rect x={172} y={14} width={140} height={212} rx={22} fill="#FFFFFF" />
        <G clipPath="url(#finger-close-up)">
          <Path
            d="M172 152 Q206 140 240 150 Q286 160 312 190 V204 Q312 226 290 226 H194 Q172 226 172 204 Z"
            fill={LOOKS[wear].cloth}
          />
          <PointingHand
            x={246}
            y={138}
            point={point}
            sleeve={LOOKS[wear].cloth}
            ring={school === 'hanbali'}
          />
        </G>
        <Rect
          x={172}
          y={14}
          width={140}
          height={212}
          rx={22}
          fill="none"
          stroke="#C9E3DA"
          strokeWidth={3}
        />
      </G>
    );
  },
};

const greeting: Scene = {
  back: (
    <G>
      <Rect width={320} height={240} fill="#E3F3EE" />
      <Path d="M70 206 H262 L274 232 H58 Z" fill="#C8442E" />
      <Path d="M78 211 H254 L262 227 H70 Z" fill="none" stroke={GLOW} strokeWidth={2} />
    </G>
  ),
  seconds: 6,
  loops: 2,
  still: 0.32,
  draw: ({ t, school, wear }) => {
    // Praying alone, a Maliki greets once, with the head only slightly to the right.
    const once = school === 'maliki';
    const turn = track(
      once
        ? [
            [0.15, 0],
            [0.38, 0.45],
            [0.7, 0.45],
            [0.9, 0],
          ]
        : [
            [0.08, 0],
            [0.26, 1],
            [0.42, 1],
            [0.56, 0],
            [0.6, 0],
            [0.76, -1],
            [0.9, -1],
            [1, 0],
          ],
      t,
    );
    const label = (on: number, x: number, text: string) => (
      <G opacity={clamp(on * 1.6 - 0.4)}>
        <Rect x={x - 38} y={58} width={76} height={26} rx={13} fill="#FFF3D1" />
        <SvgText
          x={x}
          y={76}
          fontSize={14}
          fontFamily={fonts.display}
          fill="#3D2A00"
          textAnchor="middle"
        >
          {text}
        </SvgText>
      </G>
    );
    return (
      <G>
        <BackSitting wear={wear} turn={turn} seat={seatOf(school, wear)} />
        {label(once ? turn * 2.2 : Math.max(0, turn), 258, once ? 'Once' : 'Right first')}
        {label(Math.max(0, -turn), 62, 'Then left')}
      </G>
    );
  },
};

/** One whole unit from the side, for the opening picture. */
const wholeUnit: Scene = {
  back: room(),
  seconds: 17,
  loops: 2,
  still: 0.22,
  draw: ({ t, school, wear }) => {
    const rest = resting(school, wear);
    const floor = down(school, wear);
    const raised = toEars(school, wear) ? POSES.raisedEars : POSES.raisedShoulders;
    const between = school === 'maliki' ? POSES.handsFirst : POSES.kneel;
    return (
      <G>
        {side(
          play(
            [
              [0.02, POSES.sides],
              [0.06, raised],
              [0.08, raised],
              [0.12, rest],
              [0.2, rest],
              [0.28, POSES.bow],
              [0.36, POSES.bow],
              [0.43, POSES.sides],
              [0.46, POSES.sides],
              [0.51, between],
              [0.57, floor],
              [0.64, floor],
              [0.7, POSES.sit],
              [0.75, POSES.sit],
              [0.81, floor],
              [0.88, floor],
              [0.93, between],
              [0.99, POSES.sides],
            ],
            t,
          ),
          wear,
        )}
      </G>
    );
  },
};

export const PRAYER_SCENES = {
  'prayer-whole': wholeUnit,
  'prayer-intend': intend,
  'prayer-opening': opening,
  'prayer-standing': standing,
  'prayer-bowing': bowing,
  'prayer-rising': rising,
  'prayer-prostrating': prostrating,
  'prayer-between': sittingBetween,
  'prayer-second': second,
  'prayer-again': standingUp,
  'prayer-final': finalSitting,
  'prayer-greeting': greeting,
} satisfies Record<string, Scene>;
