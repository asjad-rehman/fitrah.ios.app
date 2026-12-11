import type { ReactNode } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '../../design/tokens';
import { FrontFigure } from './front-figure';
import { CuppedHand, OpenHand } from './hand';
import { GLOW, LOOKS, SKIN, SKIN_DARK, WATER, type Wear } from './look';
import { clamp, lerp, track } from './rig';
import type { Scene, School } from './scene';

const WET = '#4FB3EE';

/** Tiles, a tap and a basin. `flow` opens the tap. */
function Washroom({
  children,
  tap = 160,
  flow = 1,
  t = 0,
  basin = true,
  to = 196,
}: {
  children?: ReactNode;
  tap?: number | null;
  flow?: number;
  t?: number;
  basin?: boolean;
  /** Where the stream lands. */
  to?: number;
}) {
  return (
    <G>
      <Rect width={320} height={240} fill="#DDF0FC" />
      {[0, 1, 2, 3, 4].map((row) => (
        <Path key={row} d={`M0 ${row * 48 + 24} H320`} stroke="#C7E4F6" strokeWidth={2} />
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((col) => (
        <Path key={col} d={`M${col * 48 + 16} 0 V240`} stroke="#C7E4F6" strokeWidth={2} />
      ))}
      {basin ? (
        <G>
          <Path d="M34 204 H286 Q278 250 236 252 H84 Q42 250 34 204 Z" fill="#FFFFFF" />
          <Rect x={26} y={196} width={268} height={13} rx={6.5} fill="#F2E7CF" />
        </G>
      ) : null}
      {tap === null ? null : (
        <G>
          <Path
            d={`M${tap + 96} -8 V22 Q${tap + 96} 34 ${tap + 80} 34 H${tap + 16} Q${tap} 34 ${tap} 48 V54`}
            stroke="#E0A010"
            strokeWidth={15}
            strokeLinejoin="round"
            fill="none"
          />
          <Rect x={tap - 11} y={46} width={22} height={11} rx={4} fill="#B97A06" />
          {flow > 0.02 ? <Stream x={tap} from={57} to={to} width={9 * flow} t={t} /> : null}
        </G>
      )}
      {children}
    </G>
  );
}

function Stream({
  x,
  from,
  to,
  width,
  t,
}: {
  x: number;
  from: number;
  to: number;
  width: number;
  t: number;
}) {
  const run = (t * 9) % 1;
  return (
    <G>
      <Path d={`M${x} ${from} V${to}`} stroke={WATER} strokeWidth={width} strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => {
        const y = from + (((i + run) / 4) % 1) * (to - from);
        return (
          <Path
            key={i}
            d={`M${x - width * 0.15} ${y} v${Math.min(12, Math.max(0, to - y))}`}
            stroke="#DDF3FF"
            strokeWidth={width * 0.28}
            strokeLinecap="round"
          />
        );
      })}
    </G>
  );
}

const drop = (x: number, y: number, k: number, key: string | number, opacity = 1) => (
  <Path
    key={key}
    transform={`translate(${x} ${y}) scale(${k})`}
    d="M0 -9 C3 -3 6 0 6 4 A6 5.5 0 0 1 -6 4 C-6 0 -3 -3 0 -9 Z"
    fill={WATER}
    opacity={opacity}
  />
);
/** Drops that leave a point and fall. */
const drips = (x: number, y: number, t: number, spread = 22, seed = 0) =>
  [0, 1, 2, 3].map((i) => {
    const life = (t * 4 + i * 0.27 + seed) % 1;
    return drop(
      x + ((i * 37 + seed * 50) % spread) - spread / 2,
      y + life * 46,
      0.75 + (i % 2) * 0.25,
      `${seed}-${i}`,
      1 - life,
    );
  });

function Tag({
  x,
  y,
  text,
  on = 1,
  w,
}: {
  x: number;
  y: number;
  text: string;
  on?: number;
  w?: number;
}) {
  const width = w ?? text.length * 7.6 + 22;
  return (
    <G opacity={on}>
      <Rect x={x - width / 2} y={y - 13} width={width} height={26} rx={13} fill="#FFF3D1" />
      <SvgText
        x={x}
        y={y + 5}
        fontSize={14}
        fontFamily={fonts.display}
        fill="#3D2A00"
        textAnchor="middle"
      >
        {text}
      </SvgText>
    </G>
  );
}

const begin: Scene = {
  seconds: 4.5,
  loops: 2,
  still: 0.6,
  draw: ({ t, wear }) => (
    <Washroom tap={null} basin={false}>
      <FrontFigure wear={wear} hands={{ right: [106, 250], left: [214, 250], palms: 0 }} />
      {[0, 1, 2].map((i) => {
        const life = (t * 2 + i / 3) % 1;
        return (
          <Circle
            key={i}
            cx={172}
            cy={146}
            r={6 + life * 26}
            fill="none"
            stroke={GLOW}
            strokeWidth={3}
            opacity={1 - life}
          />
        );
      })}
      <Circle cx={172} cy={146} r={7.5} fill={GLOW} />
    </Washroom>
  ),
};

const hands: Scene = {
  seconds: 3.4,
  loops: 3,
  still: 0.3,
  counted: 3,
  draw: ({ t, wear }) => {
    const look = LOOKS[wear];
    const rub = Math.sin(t * Math.PI * 6);
    const weave = t > 0.6;
    return (
      <Washroom t={t} to={118}>
        <G>
          <OpenHand
            x={128}
            y={148}
            rotate={44}
            scale={1.75}
            spread={weave ? 1 : 0.3}
            sleeve={look.cloth}
          />
          <OpenHand
            x={weave ? 186 + rub * 5 : 178 + rub * 11}
            y={weave ? 146 - rub * 4 : 142 + rub * 9}
            rotate={-44}
            scale={1.75}
            spread={weave ? 1 : 0.3}
            flip
            sleeve={look.cloth}
            lines={!weave}
          />
        </G>
        <Path
          d="M134 112 Q160 98 188 112"
          stroke={WET}
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
          opacity={0.85}
        />
        {drips(152, 168, t, 60)}
        {drips(178, 172, t, 40, 0.4)}
        <Tag x={160} y={222} text={weave ? 'Between the fingers' : 'Up to the wrists'} />
      </Washroom>
    );
  },
};

/** A head from the side, facing left, with nothing drawn on it but its outline. */
function SideHead({ wear, children }: { wear: Wear; children?: ReactNode }) {
  const look = LOOKS[wear];
  return (
    <G>
      <Path d="M196 250 Q196 190 232 176 H292 Q322 190 326 250 Z" fill={look.cloth} />
      <Path d="M226 150 H276 V186 Q250 198 226 186 Z" fill={SKIN_DARK} />
      <Path
        d="M214 62 Q246 34 282 54 Q312 78 300 122 Q290 150 262 156 L232 164 Q212 168 206 154 Q203 147 206 143 Q198 141 202 134 Q198 130 202 126 L204 122 Q190 120 190 114 Q192 106 203 94 Q202 76 214 62 Z"
        fill={SKIN}
      />
      <Path
        d="M203 134 Q209 135 214 133"
        stroke={SKIN_DARK}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      {children}
      <Path
        d="M258 104 Q262 90 274 94 Q284 102 276 116 Q272 126 264 124 Q258 120 262 112"
        fill={SKIN}
        stroke={SKIN_DARK}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </G>
  );
}
const Hair = () => (
  <Path
    d="M208 70 Q222 34 264 38 Q312 46 308 104 Q304 134 290 148 Q286 128 284 112 Q282 92 270 88 Q256 86 250 80 Q228 82 208 70 Z"
    fill="#3A2A22"
  />
);
/** Hair, or the scarf still worn over it. It comes down only for the head and ears. */
const Cover = ({ wear }: { wear: Wear }) =>
  wear === 'cap' ? (
    <Hair />
  ) : (
    <Path
      d="M216 62 Q226 24 272 30 Q324 42 322 112 Q322 160 330 250 H214 Q206 190 236 170 Q266 152 262 118 Q258 84 234 72 Q224 66 216 62 Z"
      fill={LOOKS.scarf.head}
    />
  );
const scarfBack = (wear: Wear) =>
  wear === 'scarf' ? (
    <Path
      d="M290 150 Q320 168 326 196 L330 250 H200 L206 196 Q214 178 236 178 Q276 178 290 150 Z"
      fill={LOOKS.scarf.head}
    />
  ) : null;

const mouth: Scene = {
  seconds: 3.6,
  loops: 3,
  still: 0.36,
  counted: 3,
  draw: ({ t, wear }) => {
    const near = track(
      [
        [0.05, 0],
        [0.3, 1],
        [0.42, 1],
        [0.58, 0],
      ],
      t,
    );
    const full = clamp((t - 0.36) * 10) * (1 - clamp((t - 0.78) * 12));
    const spit = clamp((t - 0.78) * 8) * (1 - clamp((t - 0.95) * 20));
    const swish = Math.sin(t * Math.PI * 16) * 3;
    return (
      <Washroom tap={44} flow={t < 0.2 ? 1 : 0.35} t={t} to={196}>
        <SideHead wear={wear}>
          {full > 0.02 ? (
            <Ellipse cx={222 + swish} cy={138} rx={13} ry={11} fill={WET} opacity={full * 0.8} />
          ) : null}
        </SideHead>
        <Cover wear={wear} />
        {spit > 0.02 ? (
          <Path
            d="M200 138 Q168 146 152 196"
            stroke={WATER}
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
            opacity={spit}
          />
        ) : null}
        <CuppedHand
          x={lerp(96, 178, near)}
          y={lerp(176, 140, near)}
          water={1 - clamp((t - 0.36) * 9)}
          sleeve={LOOKS[wear].cloth}
        />
        <Tag
          x={86}
          y={222}
          text={t < 0.36 ? 'Take water' : t < 0.78 ? 'Swirl it' : 'Let it out'}
          w={110}
        />
      </Washroom>
    );
  },
};

const nose: Scene = {
  seconds: 3.6,
  loops: 3,
  still: 0.36,
  counted: 3,
  draw: ({ t, wear }) => {
    const near = track(
      [
        [0.05, 0],
        [0.3, 1],
        [0.46, 1],
        [0.6, 0],
      ],
      t,
    );
    const inward = clamp((t - 0.3) * 8) * (1 - clamp((t - 0.5) * 8));
    const out = clamp((t - 0.64) * 6) * (1 - clamp((t - 0.92) * 14));
    return (
      <Washroom tap={44} flow={t < 0.2 ? 1 : 0.35} t={t} to={196}>
        <SideHead wear={wear}></SideHead>
        <Cover wear={wear} />
        {inward > 0.02 ? (
          <Path
            d="M184 122 Q196 116 204 106"
            stroke={WATER}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
            opacity={inward}
          />
        ) : null}
        {out > 0.02
          ? [0, 1, 2, 3, 4].map((i) =>
              drop(184 - i * 9 * out, 128 + i * 12 * out + out * 18, 0.8, i, out * (1 - i * 0.12)),
            )
          : null}
        <CuppedHand
          x={lerp(96, 172, near)}
          y={lerp(176, 126, near)}
          water={1 - clamp((t - 0.4) * 8)}
          sleeve={LOOKS[wear].cloth}
        />
        <Tag x={86} y={222} text={t < 0.5 ? 'Draw it in gently' : 'Blow it out'} w={148} />
      </Washroom>
    );
  },
};

const face: Scene = {
  seconds: 3.6,
  loops: 3,
  still: 0.5,
  counted: 3,
  draw: ({ t, wear }) => {
    const move = track(
      [
        [0.08, 0],
        [0.68, 1],
        [0.78, 1],
        [1, 0],
      ],
      t,
    );
    const washing = t < 0.78 ? 1 : 1 - clamp((t - 0.78) * 8);
    const y = lerp(64, 158, move);
    const look = LOOKS[wear];
    return (
      <Washroom tap={null} basin={false} t={t}>
        <Path d="M92 250 Q94 206 130 196 H190 Q226 206 228 250 Z" fill={look.cloth} />
        {wear === 'scarf' ? <Rect x={96} y={90} width={128} height={110} fill={look.head} /> : null}
        <Rect x={142} y={166} width={36} height={38} rx={10} fill={SKIN_DARK} />
        <Ellipse cx={104} cy={110} rx={9} ry={16} fill={SKIN_DARK} />
        <Ellipse cx={216} cy={110} rx={9} ry={16} fill={SKIN_DARK} />
        <Path
          d="M160 34 Q220 34 218 96 Q218 138 196 162 Q160 190 124 162 Q102 138 102 96 Q100 34 160 34 Z"
          fill={SKIN}
        />
        {wear === 'cap' ? (
          <Path
            d="M160 24 Q226 22 222 92 Q212 58 160 56 Q108 58 98 92 Q94 22 160 24 Z"
            fill="#3A2A22"
          />
        ) : (
          <Path
            d="M160 18 Q240 18 236 104 Q238 160 250 214 H214 Q196 190 200 160 Q220 136 218 96 Q212 58 160 56 Q108 58 102 96 Q100 136 120 160 Q124 190 106 214 H70 Q82 160 84 104 Q80 18 160 18 Z"
            fill={look.head}
          />
        )}
        <Defs>
          <ClipPath id="washed">
            <Rect x={90} y={40} width={140} height={Math.max(1, y - 44)} />
          </ClipPath>
        </Defs>
        <Path
          d="M160 58 Q212 60 216 98 Q214 138 194 160 Q160 184 126 160 Q106 138 104 98 Q108 60 160 58 Z"
          fill={WET}
          opacity={0.6 * washing}
          clipPath="url(#washed)"
        />
        <Path
          d="M160 57 Q213 59 217 98 Q215 139 195 161 Q160 186 125 161 Q105 139 103 98 Q107 59 160 57 Z"
          fill="none"
          stroke="#3D2A00"
          strokeWidth={2.4}
          strokeDasharray="6 6"
        />
        <G opacity={clamp(washing * 1.4)}>
          <OpenHand x={132} y={y} rotate={24} scale={1.5} skin="#D69A6D" sleeve={look.cloth} />
          <OpenHand
            x={188}
            y={y}
            rotate={-24}
            scale={1.5}
            flip
            skin="#D69A6D"
            sleeve={look.cloth}
          />
        </G>
        {drips(160, 176, t, 80)}
        <Tag x={270} y={58} text="Hairline" />
        <Tag x={278} y={112} text="Ear" />
        <Tag x={272} y={172} text="Chin" />
      </Washroom>
    );
  },
};

/** The arm lies across the stage. The second half of the step shows the other arm. */
const arms: Scene = {
  seconds: 3.4,
  loops: 6,
  still: 0.6,
  counted: 3,
  draw: ({ t: s, loop, wear }) => {
    // Three times on the right, then three on the left.
    const first = loop < 3;
    const t = s;
    const slide = track(
      [
        [0.1, 0],
        [0.72, 1],
        [0.86, 1],
      ],
      s,
    );
    const fade = 1 - clamp((s - 0.9) * 10);
    const look = LOOKS[wear];
    const x = lerp(72, 232, slide);
    return (
      <Washroom tap={null} t={t}>
        <G transform={first ? undefined : 'translate(320 0) scale(-1 1)'}>
          <Stream x={lerp(66, 206, slide)} from={-4} to={112} width={10} t={t} />
          <Path d="M236 128 L336 44" stroke={look.cloth} strokeWidth={56} strokeLinecap="round" />
          <Path
            d="M104 130 H232 L262 104"
            stroke={SKIN}
            strokeWidth={36}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <OpenHand x={78} y={130} rotate={-90} scale={1.55} spread={0.2} />
          <Path
            d={`M46 ${130} H${Math.max(50, x - 14)}`}
            stroke={WET}
            strokeWidth={30}
            strokeLinecap="round"
            opacity={0.75 * fade}
          />
          <Circle
            cx={234}
            cy={130}
            r={27}
            fill="none"
            stroke="#3D2A00"
            strokeWidth={2.4}
            strokeDasharray="6 6"
          />
          <G opacity={clamp(fade * 1.5)}>
            <Path
              d={`M${x + 12} 160 L${x + 34} 250`}
              stroke={look.cloth}
              strokeWidth={34}
              strokeLinecap="round"
            />
            <Path
              d={`M${x} 138 L${x + 8} 166`}
              stroke="#D69A6D"
              strokeWidth={24}
              strokeLinecap="round"
            />
            {[-10, -2, 6, 14].map((dx) => (
              <Path
                key={dx}
                d={`M${x + dx - 2} 134 L${x + dx - 4} 109`}
                stroke="#D69A6D"
                strokeWidth={8.4}
                strokeLinecap="round"
              />
            ))}
          </G>
          {drips(lerp(80, 220, slide), 152, t, 50)}
        </G>
        <Tag x={first ? 244 : 76} y={186} text="Elbow too" />
        <Tag x={160} y={222} text={first ? 'Right arm' : 'Left arm'} />
      </Washroom>
    );
  },
};

/** How much of the head each school counts as the least that must be wiped. */
const HEAD_PART: Record<School, { d: string; label: string }> = {
  maliki: { d: 'M208 70 Q222 34 264 38 Q312 46 308 104 Q304 134 290 148', label: 'All of it' },
  hanbali: { d: 'M208 70 Q222 34 264 38 Q312 46 308 104 Q304 134 290 148', label: 'All of it' },
  hanafi: { d: 'M208 70 Q216 46 240 40', label: 'A quarter at least' },
  shafii: { d: 'M214 58 L222 49', label: 'Any part at least' },
};
const head: Scene = {
  seconds: 4.6,
  loops: 2,
  still: 0.4,
  draw: ({ t, school, wear }) => {
    const go = track(
      [
        [0.08, 0],
        [0.48, 1],
        [0.54, 1],
        [0.94, 0],
      ],
      t,
    );
    // The path over the crown, from the front hairline to the nape.
    const angle = lerp(212, 388, go);
    const a = (angle * Math.PI) / 180;
    const hx = 258 + Math.cos(a) * 60;
    const hy = 96 + Math.sin(a) * 62;
    const part = HEAD_PART[school];
    return (
      <Washroom tap={null} basin={false} t={t}>
        <G transform="translate(-76 18)">
          <SideHead wear={wear}>
            <Hair />
            <Path
              d={part.d}
              stroke={GLOW}
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
              opacity={0.95}
            />
          </SideHead>
          {scarfBack(wear)}
          <G transform={`translate(${hx} ${hy}) rotate(${angle + 90})`}>
            <Path
              d="M-4 -12 L-34 -66"
              stroke={LOOKS[wear].cloth}
              strokeWidth={26}
              strokeLinecap="round"
            />
            <Path d="M0 -6 L-12 -28" stroke="#D69A6D" strokeWidth={18} strokeLinecap="round" />
            <Rect x={-18} y={-14} width={42} height={15} rx={7.5} fill="#D69A6D" />
            <Path d="M-12 2 H20" stroke={WET} strokeWidth={4} strokeLinecap="round" />
          </G>
        </G>
        <Tag x={62} y={52} text={t < 0.51 ? 'Front to back' : 'And back again'} w={126} />
        <Tag x={160} y={222} text={part.label} />
      </Washroom>
    );
  },
};

const ears: Scene = {
  seconds: 4,
  loops: 2,
  still: 0.5,
  draw: ({ t, wear }) => {
    const turn = t * Math.PI * 4;
    const up = Math.sin(turn);
    return (
      <Washroom tap={null} basin={false} t={t}>
        <Path d="M70 -10 Q44 120 96 250 H330 V-10 Z" fill={SKIN} />
        <Path
          d="M120 -10 Q108 60 150 70 Q232 60 250 130 Q262 200 238 250 H330 V-10 Z"
          fill="#3A2A22"
        />
        <Path
          d="M130 150 Q112 70 168 62 Q226 64 222 122 Q218 158 194 178 Q180 208 158 200 Q138 190 146 168 Z"
          fill="#D69A6D"
          stroke={SKIN_DARK}
          strokeWidth={5}
        />
        <Path
          d="M150 144 Q138 92 172 86 Q200 88 196 120 Q190 142 174 152 Q162 162 166 172"
          fill="none"
          stroke={SKIN_DARK}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <Ellipse cx={160} cy={140} rx={11} ry={13} fill="#8A5534" />
        <G transform={`translate(${Math.cos(turn) * 4} ${up * 5})`}>
          <Path d="M160 138 L84 204" stroke="#C98B5E" strokeWidth={25} strokeLinecap="round" />
          <Path
            d="M160 138 L84 204"
            stroke="#B97A50"
            strokeWidth={25}
            strokeLinecap="round"
            opacity={0.25}
          />
          <Circle cx={160} cy={138} r={6} fill="#EBC4A2" />
          <Path
            d="M92 196 L20 250"
            stroke={LOOKS[wear].cloth}
            strokeWidth={56}
            strokeLinecap="round"
          />
        </G>
        <G transform={`translate(0 ${up * 26})`}>
          <Path d="M232 126 L226 106" stroke="#B97A50" strokeWidth={27} strokeLinecap="round" />
          <Path
            d="M232 130 L250 200"
            stroke="#B97A50"
            strokeWidth={24}
            strokeLinecap="round"
            opacity={0.95}
          />
          <Path
            d="M214 96 Q206 86 202 78"
            stroke={WET}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
            opacity={0.9}
          />
        </G>
        <Tag x={78} y={120} text="Finger inside" />
        <Tag x={262} y={38} text="Thumb behind" />
      </Washroom>
    );
  },
};

const feet: Scene = {
  seconds: 3.4,
  loops: 6,
  still: 0.6,
  counted: 3,
  draw: ({ t: s, loop, wear }) => {
    // Three times on the right, then three on the left.
    const first = loop < 3;
    const t = s;
    const slide = track(
      [
        [0.06, 0],
        [0.5, 1],
        [0.58, 1],
        [0.72, 0],
      ],
      s,
    );
    const toes = s > 0.7;
    const look = LOOKS[wear];
    const x = lerp(82, 214, slide);
    const y = lerp(150, 112, slide);
    const poke = toes ? Math.sin((s - 0.7) * 60) * 5 : 0;
    return (
      <Washroom tap={null} t={t}>
        <G transform={first ? undefined : 'translate(320 0) scale(-1 1)'}>
          <Stream x={lerp(96, 206, slide)} from={-4} to={lerp(138, 104, slide)} width={10} t={t} />
          <Path d="M204 -10 H262 V60 H204 Z" fill={look.cloth} />
          <Path
            d="M208 58 H258 V120 Q270 146 264 166 Q258 178 238 178 H84 Q62 178 62 164 Q64 150 86 146 Q150 140 186 112 Q206 94 208 58 Z"
            fill={SKIN}
          />
          {[70, 82, 95, 109].map((tx, i) => (
            <Path
              key={tx}
              d={`M${tx} ${156 - i * 1.5} v13`}
              stroke={SKIN_DARK}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          ))}
          <Ellipse cx={236} cy={118} rx={9} ry={11} fill="#B97A50" opacity={0.7} />
          <Path
            d={`M74 163 Q150 162 ${Math.max(90, x - 6)} ${Math.max(116, y + 30)}`}
            stroke={WET}
            strokeWidth={20}
            strokeLinecap="round"
            fill="none"
            opacity={toes ? 0 : 0.75}
          />
          <Circle
            cx={236}
            cy={118}
            r={24}
            fill="none"
            stroke="#3D2A00"
            strokeWidth={2.4}
            strokeDasharray="6 6"
          />
          {toes ? (
            <G transform={`translate(0 ${poke})`}>
              <Path d="M88 150 L64 76" stroke="#D69A6D" strokeWidth={10} strokeLinecap="round" />
              <Path d="M58 62 L40 20" stroke="#D69A6D" strokeWidth={30} strokeLinecap="round" />
              <Path d="M36 12 L24 -20" stroke={look.cloth} strokeWidth={42} strokeLinecap="round" />
            </G>
          ) : (
            <G>
              <Path
                d={`M${x - 26} ${y - 52} L${x - 70} ${y - 130}`}
                stroke={look.cloth}
                strokeWidth={36}
                strokeLinecap="round"
              />
              <Path
                d={`M${x - 4} ${y - 8} L${x - 24} ${y - 44}`}
                stroke="#D69A6D"
                strokeWidth={26}
                strokeLinecap="round"
              />
              {[-8, 1, 10, 19].map((dx) => (
                <Path
                  key={dx}
                  d={`M${x + dx} ${y - 6} l8 22`}
                  stroke="#D69A6D"
                  strokeWidth={8.6}
                  strokeLinecap="round"
                />
              ))}
            </G>
          )}
          {drips(130, 180, t, 90)}
        </G>
        <Tag x={first ? 284 : 36} y={146} text="Ankle" w={62} />
        <Tag
          x={160}
          y={222}
          text={`${first ? 'Right foot' : 'Left foot'}${toes ? ', between the toes' : ''}`}
        />
      </Washroom>
    );
  },
};

const done: Scene = {
  seconds: 4,
  loops: 2,
  still: 0.5,
  draw: ({ t, wear }) => (
    <Washroom tap={null} basin={false}>
      <FrontFigure wear={wear} hands={{ right: [106, 250], left: [214, 250], palms: 0 }} />
      {[
        [62, 60],
        [258, 52],
        [84, 150],
        [244, 148],
        [48, 110],
        [276, 104],
      ].map(([x, y], i) => {
        const k = 0.5 + 0.5 * Math.sin(t * Math.PI * 4 + i);
        return (
          <Path
            key={x}
            transform={`translate(${x} ${y}) scale(${0.6 + k * 0.7})`}
            d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z"
            fill={i % 2 ? GLOW : '#FFFFFF'}
            opacity={0.4 + k * 0.6}
          />
        );
      })}
    </Washroom>
  ),
};

export const WUDU_SCENES = {
  'wudu-begin': begin,
  'wudu-hands': hands,
  'wudu-mouth': mouth,
  'wudu-nose': nose,
  'wudu-face': face,
  'wudu-arms': arms,
  'wudu-head': head,
  'wudu-ears': ears,
  'wudu-feet': feet,
  'wudu-done': done,
} satisfies Record<string, Scene>;
