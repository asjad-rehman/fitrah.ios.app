import { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '../../design/tokens';
import { FrontFigure, FrontHead } from './front-figure';
import { OpenHand } from './hand';
import { GLOW, LOOKS, SKIN, SKIN_DARK, type Wear } from './look';
import { room } from './prayer-scenes';
import { POSES, clamp, keyed, lerp, mixPose, track, type Pose } from './rig';
import { STAGE, type Scene, type School } from './scene';
import { SideFigure } from './side-figure';

const EARTH = '#C98A4B';
const EARTH_DARK = '#9C6430';
const DUST = '#E2B57C';
const INK = '#3D2A00';

const Tag = ({ x, y, text, on = 1 }: { x: number; y: number; text: string; on?: number }) => {
  const width = text.length * 7.6 + 22;
  return (
    <G opacity={on}>
      <Rect x={x - width / 2} y={y - 13} width={width} height={26} rx={13} fill="#FFF3D1" />
      <SvgText
        x={x}
        y={y + 5}
        fontSize={14}
        fontFamily={fonts.display}
        fill={INK}
        textAnchor="middle"
      >
        {text}
      </SvgText>
    </G>
  );
};
const keys = (list: [number, number][], t: number) => track(list, t);

const outdoors = (
  <G>
    <Rect width={320} height={240} fill="#FCE9CF" />
    <Circle cx={262} cy={48} r={22} fill="#FFD98A" />
    <Path d="M0 150 Q80 118 170 146 T320 132 V240 H0 Z" fill="#EBC391" />
  </G>
);

/* ---------- No water ---------- */

const when: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.8,
  back: outdoors,
  draw: ({ t }) => {
    const swap = clamp((t - 0.35) * 5);
    return (
      <G>
        <G opacity={1 - swap * 0.75}>
          <Path d="M52 70 H96 Q106 70 106 82 V92" stroke="#8A97A0" strokeWidth={13} fill="none" />
          <Path
            d="M106 112 C110 121 115 125 115 131 A9 8 0 0 1 97 131 C97 125 102 121 106 112 Z"
            fill="#4BA9E3"
            opacity={0.35}
          />
        </G>
        <Path
          d="M66 62 L146 142 M146 62 L66 142"
          stroke="#C8442E"
          strokeWidth={8}
          strokeLinecap="round"
          opacity={swap}
        />
        <G opacity={0.25 + swap * 0.75}>
          <Path d="M178 178 Q226 128 286 178 Z" fill={EARTH} />
          <Path d="M170 178 H294" stroke={EARTH_DARK} strokeWidth={7} strokeLinecap="round" />
        </G>
        <Tag x={106} y={212} text="No water, or harm" />
        <Tag x={240} y={212} text="Clean earth" on={swap} />
      </G>
    );
  },
};

const bandage: Scene = {
  seconds: 4.4,
  loops: 2,
  still: 0.5,
  back: (
    <G>
      <Rect width={320} height={240} fill="#DDF0FC" />
      <Path d="M34 206 H286 Q278 250 236 252 H84 Q42 250 34 206 Z" fill="#FFFFFF" />
    </G>
  ),
  draw: ({ t, wear, school }) => {
    const x = lerp(
      128,
      226,
      keys(
        [
          [0.1, 0],
          [0.6, 1],
          [0.75, 1],
          [1, 0],
        ],
        t,
      ),
    );
    const cloth = LOOKS[wear].cloth;
    return (
      <G>
        <Path d="M272 112 L336 50" stroke={cloth} strokeWidth={56} strokeLinecap="round" />
        <Path d="M96 126 H262" stroke={SKIN} strokeWidth={38} strokeLinecap="round" />
        <OpenHand x={72} y={126} rotate={-90} scale={1.6} spread={0.2} />
        <Rect x={118} y={102} width={116} height={48} rx={10} fill="#FFFFFF" />
        {[132, 152, 172, 192, 212].map((bx) => (
          <Path key={bx} d={`M${bx} 103 L${bx + 12} 149`} stroke="#D8DEE4" strokeWidth={3} />
        ))}
        <Path
          d={`M122 108 H${school === 'hanafi' ? Math.min(x, 206) : x}`}
          stroke="#4FB3EE"
          strokeWidth={9}
          strokeLinecap="round"
          opacity={0.7}
        />
        <G>
          <Path
            d={`M${x + 22} 48 L${x + 64} -30`}
            stroke={cloth}
            strokeWidth={34}
            strokeLinecap="round"
          />
          <Path
            d={`M${x + 4} 84 L${x + 18} 54`}
            stroke="#D69A6D"
            strokeWidth={24}
            strokeLinecap="round"
          />
          <Rect x={x - 28} y={82} width={42} height={17} rx={8.5} fill="#D69A6D" />
        </G>
        <Tag x={160} y={182} text={school === 'hanafi' ? 'Most of it' : 'Wipe over it'} />
      </G>
    );
  },
};

const strike: Scene = {
  seconds: 4.2,
  loops: 2,
  still: 0.36,
  back: (
    <G>
      {outdoors}
      <Path d="M40 196 Q160 152 280 196 L292 240 H28 Z" fill={EARTH} />
      <Path d="M40 196 Q160 152 280 196" stroke={EARTH_DARK} strokeWidth={4} fill="none" />
    </G>
  ),
  draw: ({ t, wear }) => {
    const down = keys(
      [
        [0.08, 0],
        [0.3, 1],
        [0.46, 1],
        [0.62, 0],
      ],
      t,
    );
    const shake = t > 0.64 && t < 0.92 ? Math.sin(t * 90) * 4 : 0;
    const y = lerp(84, 156, down);
    const puff = clamp((t - 0.3) * 8) * (1 - clamp((t - 0.5) * 5));
    return (
      <G>
        {[-1, 1].map((side) => (
          <Circle
            key={side}
            cx={160 + side * 92}
            cy={170}
            r={8 + puff * 14}
            fill={DUST}
            opacity={puff * 0.7}
          />
        ))}
        {(
          [
            [118, false],
            [202, true],
          ] as const
        ).map(([x, flip]) => (
          <OpenHand
            key={x}
            x={x + shake}
            y={y}
            scale={1.5}
            rotate={flip ? 168 : -168}
            spread={1}
            flip={!flip}
            lines={false}
            sleeve={LOOKS[wear].cloth}
          />
        ))}
        {shake
          ? [100, 140, 182, 222].map((x, i) => (
              <Circle
                key={x}
                cx={x}
                cy={136 + ((t * 300 + i * 14) % 40)}
                r={2.6}
                fill={EARTH_DARK}
              />
            ))
          : null}
        <Tag x={160} y={222} text={t < 0.62 ? 'Press' : 'Shake off'} />
      </G>
    );
  },
};

const dustFace: Scene = {
  seconds: 4,
  loops: 1,
  still: 0.5,
  back: outdoors,
  draw: ({ t, wear }) => {
    const y = lerp(
      66,
      156,
      keys(
        [
          [0.12, 0],
          [0.8, 1],
        ],
        t,
      ),
    );
    const cloth = LOOKS[wear].cloth;
    return (
      <G>
        {wear === 'cap' ? (
          <Rect x={140} y={150} width={40} height={66} rx={12} fill={SKIN_DARK} />
        ) : null}
        <Path d="M92 250 Q94 214 130 204 H190 Q226 214 228 250 Z" fill={cloth} />
        <FrontHead x={160} y={108} r={62} wear={wear} />
        <Defs>
          <ClipPath id="dusted">
            <Ellipse
              cx={160}
              cy={wear === 'cap' ? 122 : 110}
              rx={wear === 'cap' ? 58 : 47}
              ry={wear === 'cap' ? 50 : 58}
            />
          </ClipPath>
        </Defs>
        <Rect
          x={100}
          y={40}
          width={120}
          height={Math.max(1, y - 50)}
          fill={DUST}
          opacity={0.55}
          clipPath="url(#dusted)"
        />
        <OpenHand x={132} y={y} rotate={22} scale={1.4} skin="#D69A6D" sleeve={cloth} />
        <OpenHand x={188} y={y} rotate={-22} scale={1.4} flip skin="#D69A6D" sleeve={cloth} />
        <Tag x={272} y={222} text="Once" />
      </G>
    );
  },
};

const dustHands: Scene = {
  seconds: 4,
  loops: 2,
  still: 0.5,
  back: outdoors,
  draw: ({ t, loop, wear, school }) => {
    const wrist = school === 'hanbali';
    const first = loop % 2 === 0;
    const x = lerp(
      64,
      wrist ? 122 : 236,
      keys(
        [
          [0.1, 0],
          [0.75, 1],
          [0.95, 1],
        ],
        t,
      ),
    );
    const cloth = LOOKS[wear].cloth;
    return (
      <G>
        <G transform={first ? 'scale(1 1)' : 'translate(320 0) scale(-1 1)'}>
          <Path d="M240 124 L336 44" stroke={cloth} strokeWidth={56} strokeLinecap="round" />
          <Path
            d="M104 126 H236 L264 102"
            stroke={SKIN}
            strokeWidth={36}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <OpenHand x={78} y={126} rotate={-90} scale={1.55} spread={wrist ? 0.8 : 0.2} />
          <Path
            d={`M46 126 H${Math.max(50, x - 12)}`}
            stroke={DUST}
            strokeWidth={28}
            strokeLinecap="round"
            opacity={0.65}
          />
          <Circle
            cx={wrist ? 120 : 236}
            cy={126}
            r={26}
            fill="none"
            stroke={INK}
            strokeWidth={2.4}
            strokeDasharray="6 6"
          />
          <Path
            d={`M${x + 12} 158 L${x + 34} 250`}
            stroke={cloth}
            strokeWidth={34}
            strokeLinecap="round"
          />
          <Path
            d={`M${x} 136 L${x + 8} 162`}
            stroke="#D69A6D"
            strokeWidth={24}
            strokeLinecap="round"
          />
          <Rect x={x - 16} y={102} width={34} height={36} rx={12} fill="#D69A6D" />
        </G>
        <Tag x={first ? 100 : 220} y={46} text={wrist ? 'To the wrist' : 'To the elbow'} />
        <Tag x={160} y={222} text={first ? 'Right first' : 'Then left'} />
      </G>
    );
  },
};

const ready: Scene = {
  seconds: 4,
  loops: 2,
  still: 0.5,
  back: outdoors,
  draw: ({ t, wear }) => (
    <G>
      <FrontFigure wear={wear} hands={{ right: [106, 250], left: [214, 250], palms: 0 }} />
      {[
        [62, 70],
        [258, 98],
        [80, 160],
        [246, 168],
      ].map(([x, y], i) => (
        <Path
          key={x}
          transform={`translate(${x} ${y}) scale(${0.8 + 0.5 * Math.sin(t * 12 + i)})`}
          d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z"
          fill={GLOW}
        />
      ))}
    </G>
  ),
};

/* ---------- Ill ---------- */

const HEELS = 112;
const side = (pose: Pose, wear: Wear) => (
  <SideFigure pose={pose} x={HEELS} floor={STAGE.floor} wear={wear} />
);
const lean = (torso: number, head: number): Pose => ({ ...POSES.sit, torso, head });
const SIT_BOW = lean(56, 44);
const SIT_LOW = lean(30, 14);
const play = (list: [number, Pose][], t: number) => keyed(list, t, mixPose);

/** A head lying down: crown to the left, face up the page. */
function LyingHead({ x, y, r, wear }: { x: number; y: number; r: number; wear: Wear }) {
  const look = LOOKS[wear];
  return (
    <G transform={`translate(${x} ${y}) scale(${r / 20})`}>
      {wear === 'scarf' ? (
        <G>
          <Path
            d="M2 -21 A22 22 0 1 0 4 22 Q24 24 42 20 V-6 Q26 -6 18 -13 Q12 -21 2 -21 Z"
            fill={look.head}
          />
          <Ellipse cx={3} cy={-8} rx={13} ry={12} fill={SKIN} />
        </G>
      ) : (
        <G>
          <Rect x={12} y={-8} width={26} height={16} fill={SKIN} />
          <Circle cx={0} cy={0} r={20} fill={SKIN} />
          <Path d="M-3 -19.8 A20 20 0 0 0 5 19.4 Q-6 0 -3 -19.8 Z" fill={look.head} />
        </G>
      )}
      <Ellipse cx={4} cy={-19.5} rx={3.6} ry={4} fill={SKIN} />
    </G>
  );
}

/** On the back, feet to the qiblah. `nod` lifts the head for bowing and prostration. */
function OnBack({ wear, nod, knees }: { wear: Wear; nod: number; knees: boolean }) {
  const look = LOOKS[wear];
  const lift = nod * 10;
  return (
    <G>
      <Rect x={40} y={186} width={56} height={22} rx={11} fill="#FFFFFF" />
      <Path d="M104 194 H188" stroke={look.cloth} strokeWidth={34} strokeLinecap="round" />
      <Path
        d={knees ? 'M186 194 L222 152 L246 198' : 'M186 196 H262'}
        stroke={look.cloth}
        strokeWidth={25}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d={knees ? 'M248 204 H262' : 'M268 200 V184'}
        stroke={SKIN}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Path
        d="M112 186 Q140 172 166 184"
        stroke={look.clothDark}
        strokeWidth={13}
        strokeLinecap="round"
        fill="none"
      />
      <G transform={`translate(0 ${-lift}) rotate(${nod * 16} 92 182)`}>
        <LyingHead x={72} y={176} r={15.5} wear={wear} />
      </G>
    </G>
  );
}

/**
 * On the right side, seen from above, with the qiblah at the top. The head is on the right of the
 * picture: facing up the page with the right side down puts it there, and nowhere else.
 */
function OnSide({ wear, nod }: { wear: Wear; nod: number }) {
  const look = LOOKS[wear];
  return (
    <G>
      <Rect x={34} y={74} width={252} height={112} rx={20} fill="#FFFFFF" />
      <Rect x={212} y={88} width={64} height={84} rx={16} fill="#DDF0FC" />
      <G transform="translate(320 0) scale(-1 1)">
        <Path
          d="M112 112 Q160 96 210 112 Q258 118 268 140 Q262 162 208 158 Q160 166 112 152 Z"
          fill={look.cloth}
        />
        <Path
          d="M124 112 Q136 92 160 96"
          stroke={look.clothDark}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={166} cy={97} r={7} fill={SKIN} />
        <G transform={`rotate(${nod * 24} 104 132)`}>
          <LyingHead x={80} y={130} r={21} wear={wear} />
        </G>
      </G>
      <Path
        d="M160 56 V24 M151 34 L160 24 L169 34"
        stroke="#075445"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <SvgText
        x={148}
        y={46}
        fontSize={13}
        fontFamily={fonts.display}
        fill="#075445"
        textAnchor="end"
      >
        Qiblah
      </SvgText>
    </G>
  );
}

const ladder: Scene = {
  seconds: 6,
  loops: 2,
  still: 0.5,
  back: room(),
  draw: ({ t, wear }) => {
    const stage = Math.min(2, Math.floor(t * 3));
    return (
      <G>
        {stage < 2 ? (
          side(stage === 0 ? POSES.belowChest : POSES.sit, wear)
        ) : (
          <OnBack wear={wear} nod={0} knees />
        )}
        <Tag x={234} y={44} text={['Stand', 'Or sit', 'Or lie down'][stage]!} />
      </G>
    );
  },
};
const nodding = (t: number) =>
  keys(
    [
      [0.1, 0],
      [0.25, 0.5],
      [0.4, 0.5],
      [0.5, 0],
      [0.6, 1],
      [0.8, 1],
      [0.95, 0],
    ],
    t,
  );

const sitting: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.8,
  back: room(),
  draw: ({ t, wear }) =>
    side(
      play(
        [
          [0.1, POSES.sides],
          [0.3, POSES.kneel],
          [0.55, POSES.sit],
        ],
        t,
      ),
      wear,
    ),
};
const bowSitting: Scene = {
  seconds: 4.5,
  loops: 2,
  still: 0.6,
  back: room(),
  draw: ({ t, wear }) =>
    side(
      play(
        [
          [0.12, POSES.sit],
          [0.42, SIT_BOW],
          [0.75, SIT_BOW],
          [1, POSES.sit],
        ],
        t,
      ),
      wear,
    ),
};
const lower: Scene = {
  seconds: 6,
  loops: 2,
  still: 0.8,
  back: room(),
  draw: ({ t, wear }) => {
    const first = t < 0.48;
    return (
      <G>
        {side(
          play(
            [
              [0.06, POSES.sit],
              [0.2, SIT_BOW],
              [0.36, SIT_BOW],
              [0.48, POSES.sit],
              [0.7, SIT_LOW],
              [0.92, SIT_LOW],
              [1, POSES.sit],
            ],
            t,
          ),
          wear,
        )}
        <Tag x={266} y={first ? 84 : 108} text={first ? 'Bowing' : 'Lower'} />
      </G>
    );
  },
};
const onBackFirst = (school: School) => school === 'hanafi';
const lying: Scene = {
  seconds: 6,
  loops: 2,
  still: 0.3,
  back: <Rect width={320} height={240} fill="#E3F3EE" />,
  draw: ({ t, wear, school }) => {
    const nod = nodding(t);
    return (
      <G>
        {onBackFirst(school) ? (
          <G>
            <Rect y={208} width={320} height={32} fill="#C9DED7" />
            <OnBack wear={wear} nod={nod} knees />
            <Path
              d="M262 226 H294 M287 220 L294 226 L287 232"
              stroke="#075445"
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
            />
            <SvgText
              x={256}
              y={231}
              fontSize={13}
              fontFamily={fonts.display}
              fill="#075445"
              textAnchor="end"
            >
              Qiblah
            </SvgText>
          </G>
        ) : (
          <OnSide wear={wear} nod={nod} />
        )}
        <Tag
          x={104}
          y={onBackFirst(school) ? 60 : 216}
          text={nod > 0.75 ? 'Lower' : nod > 0.2 ? 'Bowing' : 'Reciting'}
        />
      </G>
    );
  },
};
const LEAST: Record<School, string> = {
  hanafi: 'When you are able',
  maliki: 'However you can',
  shafii: 'Eyelids, or the heart',
  hanbali: 'With your eyes',
};
const least: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.4,
  back: <Rect width={320} height={240} fill="#E3F3EE" />,
  draw: ({ t, wear, school }) => {
    const glow = 0.5 + 0.5 * Math.sin(t * Math.PI * 4);
    return (
      <G>
        <Circle cx={160} cy={112} r={84 + glow * 10} fill={GLOW} opacity={0.16 + glow * 0.12} />
        <FrontHead x={160} y={112} r={54} wear={wear} />
        {[-1, 1].map((s) => (
          <Path
            key={s}
            d={`M${160 + s * 20 - 9} 116 Q${160 + s * 20} ${116 + (school === 'hanafi' ? 6 : glow * 9)} ${160 + s * 20 + 9} 116`}
            stroke={SKIN_DARK}
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        <Tag x={160} y={218} text={LEAST[school]} />
      </G>
    );
  },
};

/* ---------- Travel ---------- */

const leaving: Scene = {
  seconds: 5.5,
  loops: 2,
  still: 0.72,
  back: (
    <G>
      {outdoors}
      <Path d="M0 186 H320" stroke="#8A7A66" strokeWidth={30} />
      <Path d="M6 186 H320" stroke="#FFF3D1" strokeWidth={2.4} strokeDasharray="16 12" />
      {[
        [14, 46],
        [52, 64],
        [92, 50],
      ].map(([x, h]) => (
        <G key={x}>
          <Rect x={x} y={170 - h!} width={34} height={h} fill="#F7E2BC" />
          <Path
            d={`M${x! - 4} ${170 - h!} L${x! + 17} ${150 - h!} L${x! + 38} ${170 - h!} Z`}
            fill="#C8442E"
          />
          <Rect x={x! + 11} y={182 - h!} width={12} height={14} fill="#8A5A00" />
        </G>
      ))}
      <Path d="M146 170 V92" stroke={INK} strokeWidth={2.6} strokeDasharray="5 5" />
    </G>
  ),
  draw: ({ t }) => {
    const x = lerp(
      10,
      250,
      keys(
        [
          [0.05, 0],
          [0.9, 1],
        ],
        t,
      ),
    );
    return (
      <G>
        <G transform={`translate(${x} 0)`}>
          <Path
            d="M0 178 V162 Q2 156 10 156 H16 L24 144 H44 L54 156 H60 Q66 158 66 178 Z"
            fill="#1670B0"
          />
          <Path d="M22 156 L28 148 H42 L48 156 Z" fill="#DDF0FC" />
          <Circle cx={16} cy={180} r={7.5} fill="#23302C" />
          <Circle cx={50} cy={180} r={7.5} fill="#23302C" />
        </G>
        <Tag x={146} y={76} text="Last houses" />
        <Tag x={234} y={122} text="Shorter from here" on={clamp((x - 150) / 30)} />
      </G>
    );
  },
};

const PRAYERS = [
  ['Fajr', 2, 2],
  ['Zuhr', 4, 2],
  ['Asr', 4, 2],
  ['Maghrib', 3, 3],
  ['Isha', 4, 2],
] as const;
const paper = <Rect width={320} height={240} fill="#E3F3EE" />;
const unit = (x: number, y: number, on: number, key: string, color = '#12997D') => (
  <G key={key} opacity={on}>
    <Rect x={x} y={y} width={34} height={25} rx={7} fill={color} />
  </G>
);
const fourTwo: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.85,
  back: paper,
  draw: ({ t }) => {
    const gone = keys(
      [
        [0.25, 0],
        [0.55, 1],
      ],
      t,
    );
    return (
      <G>
        {PRAYERS.map(([name, full, short], i) => {
          const x = 20 + i * 58;
          return (
            <G key={name}>
              <Path
                d={`M${x - 6} 178 H${x + 46}`}
                stroke="#075445"
                strokeWidth={4}
                strokeLinecap="round"
              />
              {Array.from({ length: full }, (_, u) =>
                unit(
                  x + 3,
                  146 - u * 30 - (u >= short ? gone * 26 : 0),
                  u >= short ? 1 - gone : 1,
                  `${name}${u}`,
                ),
              )}
              <SvgText
                x={x + 20}
                y={202}
                fontSize={14}
                fontFamily={fonts.display}
                fill={INK}
                textAnchor="middle"
              >
                {name}
              </SvgText>
            </G>
          );
        })}
      </G>
    );
  },
};

const behind: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.9,
  back: room(),
  draw: ({ t, wear }) => {
    const pose = play(
      [
        [0.1, POSES.belowChest],
        [0.35, POSES.bow],
        [0.55, POSES.bow],
        [0.8, POSES.sides],
      ],
      t,
    );
    return (
      <G>
        <SideFigure pose={pose} x={86} floor={STAGE.floor} wear={wear} />
        <SideFigure pose={pose} x={204} floor={STAGE.floor} wear="cap" />
        {[0, 1, 2, 3].map((u) => unit(8, 150 - u * 30, clamp(t * 6 - u), `u${u}`, '#0B7A63'))}
      </G>
    );
  },
};

const DAYS: Record<School, number> = { hanafi: 15, maliki: 4, shafii: 4, hanbali: 5 };
const staying: Scene = {
  seconds: 5.5,
  loops: 2,
  still: 0.95,
  back: paper,
  draw: ({ t, school }) => {
    const days = DAYS[school];
    const filled = clamp(t * 1.4) * days;
    return (
      <G>
        <Rect x={22} y={38} width={236} height={148} rx={18} fill="#FFFFFF" />
        <Rect x={22} y={38} width={236} height={30} rx={14} fill="#C8442E" />
        {Array.from({ length: 15 }, (_, d) => (
          <Rect
            key={d}
            x={38 + (d % 5) * 42}
            y={80 + Math.floor(d / 5) * 34}
            width={34}
            height={26}
            rx={7}
            fill={d < days ? GLOW : '#E3F3EE'}
            opacity={d < days ? 0.25 + 0.75 * clamp(filled - d) : 1}
          />
        ))}
        <Tag
          x={160}
          y={208}
          text={school === 'hanbali' ? 'More than 4 days' : `${days} days`}
          on={clamp(t * 4 - 2)}
        />
      </G>
    );
  },
};

const together: Scene = {
  seconds: 5,
  loops: 2,
  still: 0.8,
  back: paper,
  draw: ({ t, school }) => {
    const allowed = school !== 'hanafi';
    const near = allowed
      ? keys(
          [
            [0.2, 0],
            [0.55, 1],
          ],
          t,
        )
      : 0;
    const pair = (a: string, b: string, y: number, color: string) => (
      <G>
        {[
          [a, 88 + near * 24],
          [b, 232 - near * 24],
        ].map(([name, x]) => (
          <G key={String(name)}>
            <Rect x={Number(x) - 46} y={y} width={92} height={50} rx={16} fill={color} />
            <SvgText
              x={Number(x)}
              y={y + 31}
              fontSize={18}
              fontFamily={fonts.display}
              fill="#FFFFFF"
              textAnchor="middle"
            >
              {String(name)}
            </SvgText>
          </G>
        ))}
      </G>
    );
    return (
      <G>
        {pair('Zuhr', 'Asr', 40, '#1670B0')}
        {pair('Maghrib', 'Isha', 112, '#6544C4')}
        <Tag x={160} y={204} text={allowed ? 'One after the other' : 'Each at its own time'} />
      </G>
    );
  },
};

export const HARDSHIP_SCENES = {
  'nw-when': when,
  'nw-bandage': bandage,
  'nw-strike': strike,
  'nw-face': dustFace,
  'nw-hands': dustHands,
  'nw-after': ready,
  'ill-choose': ladder,
  'ill-sit': sitting,
  'ill-bow': bowSitting,
  'ill-prostrate': lower,
  'ill-lie': lying,
  'ill-least': least,
  'trip-leave': leaving,
  'trip-four-two': fourTwo,
  'trip-behind': behind,
  'trip-stay': staying,
  'trip-combine': together,
} satisfies Record<string, Scene>;
