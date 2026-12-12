import type { ReactNode } from 'react';
import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '../../design/tokens';
import { OpenHand } from './hand';
import { GLOW, LOOKS, SKIN, SKIN_DARK, WATER, type Wear } from './look';
import { clamp, ease, lerp, track } from './rig';
import type { Scene, School } from './scene';

/*
 * Wiping over leather socks (khuffs). Every scene shows the right foot from the side, toes on
 * the left, like the foot in the wudu guide, so the two guides read as one.
 */

const LEATHER = '#8C5A32';
const LEATHER_DARK = '#6B4123';
const STITCH = '#E2BE92';
const WET = '#5CC2FA';
const INK = '#3D2A00';
const YES = '#0B7A63';
const NO = '#C8442E';

const FOOT =
  'M208 58 H258 V120 Q270 146 264 166 Q258 178 238 178 H84 Q62 178 62 164 Q64 150 86 146 Q150 140 186 112 Q206 94 208 58 Z';
const KHUFF =
  'M198 34 H268 V120 Q280 148 274 168 Q268 186 240 186 H82 Q54 186 54 166 Q56 146 82 140 Q146 132 180 104 Q196 86 198 34 Z';

function Tag({ x, y, text, on = 1 }: { x: number; y: number; text: string; on?: number }) {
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
}

/** The tiled wall from the wudu guide, with or without the basin. */
const washroom = (basin = true) => (
  <G>
    <Rect width={320} height={240} fill="#DDF0FC" />
    <Path
      d={`${[0, 1, 2, 3, 4].map((row) => `M0 ${row * 48 + 24} H320`).join(' ')} ${[0, 1, 2, 3, 4, 5, 6].map((col) => `M${col * 48 + 16} 0 V240`).join(' ')}`}
      stroke="#C7E4F6"
      strokeWidth={2}
    />
    {basin ? (
      <G>
        <Path d="M34 204 H286 Q278 250 236 252 H84 Q42 250 34 204 Z" fill="#FFFFFF" />
        <Rect x={26} y={196} width={268} height={13} rx={6.5} fill="#F2E7CF" />
      </G>
    ) : null}
  </G>
);

/** Water running down from the top of the picture. */
function Stream({ x, to, t }: { x: number; to: number; t: number }) {
  const run = (t * 9) % 1;
  return (
    <G>
      <Path d={`M${x} -4 V${to}`} stroke={WATER} strokeWidth={10} strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => {
        const y = -4 + (((i + run) / 4) % 1) * (to + 4);
        return (
          <Path
            key={i}
            d={`M${x - 1.5} ${y} v${Math.min(12, Math.max(0, to - y))}`}
            stroke="#DDF3FF"
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        );
      })}
    </G>
  );
}

/** Water left on skin or leather: a bright stroke with a light sheen along it. */
function Wet({ d, width, on = 1 }: { d: string; width: number; on?: number }) {
  return (
    <G opacity={on}>
      <Path
        d={d}
        stroke={WET}
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
        opacity={0.9}
      />
      <Path
        d={d}
        stroke="#FFFFFF"
        strokeWidth={Math.max(1.5, width * 0.22)}
        strokeLinecap="round"
        strokeDasharray={`${width * 1.4} ${width * 1.1}`}
        fill="none"
        opacity={0.75}
      />
    </G>
  );
}

/** The trouser leg and bare foot. */
function Leg({ wear }: { wear: Wear }) {
  return (
    <G>
      <Path d="M204 -10 H262 V60 H204 Z" fill={LOOKS[wear].cloth} />
      <Path d={FOOT} fill={SKIN} />
      {[70, 82, 95, 109].map((tx, i) => (
        <Path
          key={tx}
          d={`M${tx} ${156 - i * 1.5} v13`}
          stroke={SKIN_DARK}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ))}
    </G>
  );
}

/** A leather sock covering the foot and ankle, with its sole, seam and rim. */
function Khuff({ fill = LEATHER, seam = STITCH }: { fill?: string; seam?: string }) {
  return (
    <G>
      <Path d={KHUFF} fill={fill} />
      <Path
        d="M54 170 Q58 186 82 186 H240 Q268 186 274 170"
        stroke={LEATHER_DARK}
        strokeWidth={9}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M92 148 Q150 140 186 112 Q204 92 206 46"
        stroke={seam}
        strokeWidth={2.4}
        strokeDasharray="5 5"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M110 158 Q160 152 200 120"
        stroke="#FFFFFF"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
        opacity={0.18}
      />
      <Rect x={194} y={28} width={78} height={13} rx={5} fill={LEATHER_DARK} />
    </G>
  );
}

const Tick = ({ x, y, ok, size = 1 }: { x: number; y: number; ok: boolean; size?: number }) => (
  <G transform={`translate(${x} ${y}) scale(${size})`}>
    <Circle r={15} fill={ok ? YES : NO} />
    <Path
      d={ok ? 'M-7 0 L-2 6 L8 -6' : 'M-6 -6 L6 6 M6 -6 L-6 6'}
      stroke="#FFFFFF"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </G>
);

const plain = (floor = true) => (
  <G>
    <Rect width={320} height={240} fill="#E9F4EF" />
    {floor ? <Rect y={196} width={320} height={44} fill="#D3E8DF" /> : null}
  </G>
);

/** Washroom wall with a floor, for scenes away from the basin. */
const tiledFloor = (
  <G>
    {washroom(false)}
    <Rect y={192} width={320} height={48} fill="#BFDDEF" />
  </G>
);

/* ---------- Put them on after wudu ---------- */

const putOn: Scene = {
  back: washroom(),
  seconds: 5,
  loops: 2,
  still: 0.92,
  draw: ({ t, wear }) => {
    const on = ease(clamp((t - 0.4) / 0.38));
    const wet = 1 - clamp((t - 0.3) * 10);
    const drip = (t * 4) % 1;
    return (
      <G>
        <Leg wear={wear} />
        <G opacity={wet}>
          <Wet d="M74 163 Q150 162 204 112" width={16} />
          {[96, 150, 206].map((x, i) => (
            <Path
              key={x}
              d={`M${x} ${178 + ((drip + i / 3) % 1) * 18} q-4 7 0 9 q4 -2 0 -9 Z`}
              fill={WATER}
            />
          ))}
        </G>
        <G
          transform={`translate(${lerp(-170, 0, on)} ${lerp(-120, 0, on)}) rotate(${lerp(-18, 0, on)} 160 110)`}
          opacity={t < 0.38 ? 0 : 1}
        >
          <Khuff />
        </G>
        {t > 0.82 ? (
          <Path
            d="M286 70 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z"
            fill={GLOW}
            opacity={clamp((t - 0.82) * 8)}
          />
        ) : null}
        <Tag x={100} y={34} text={t < 0.38 ? 'Wash your feet' : 'Then put them on'} />
      </G>
    );
  },
};

/* ---------- Which socks count ---------- */

/** Thick cloth socks count for Hanafis and Hanbalis. Malikis and Shafi'is need leather. */
const thickCounts = (school: School) => school === 'hanafi' || school === 'hanbali';

const which: Scene = {
  back: plain(),
  seconds: 4.5,
  loops: 1,
  still: 0.95,
  draw: ({ t, school }) => {
    const pop = (from: number) => ease(clamp((t - from) / 0.14));
    const sock = (x: number, body: ReactNode) => (
      <G transform={`translate(${x} 92) scale(0.42)`}>{body}</G>
    );
    const ribs = [210, 222, 234, 246, 258].map((rx) => `M${rx} 46 V112`).join(' ');
    return (
      <G>
        {sock(-22, <Khuff />)}
        {sock(
          86,
          <G>
            <Path d={KHUFF} fill="#6F82A8" />
            <Path d={ribs} stroke="#5A6C92" strokeWidth={5} />
            <Path
              d="M54 166 Q56 146 82 140 L96 138 Q100 176 82 186 Q54 186 54 166 Z"
              fill="#53668C"
            />
            <Path
              d="M258 120 Q280 148 274 168 Q268 186 240 186 L232 186 Q236 140 258 120 Z"
              fill="#53668C"
            />
            <Rect x={194} y={28} width={78} height={13} rx={5} fill="#53668C" />
          </G>,
        )}
        {sock(
          194,
          <G>
            <Path d={FOOT} fill={SKIN} />
            <Path d={KHUFF} fill="#F4E6D6" opacity={0.55} />
            <Path
              d="M70 150 H270 M66 164 H272 M200 70 H268 M200 92 H268"
              stroke="#E6D3BE"
              strokeWidth={3}
              opacity={0.8}
            />
            <Rect x={194} y={28} width={78} height={13} rx={5} fill="#E6D3BE" />
          </G>,
        )}
        <Tick x={50} y={62} ok size={pop(0.1)} />
        <Tick x={158} y={62} ok={thickCounts(school)} size={pop(0.38)} />
        <Tick x={266} y={62} ok={false} size={pop(0.66)} />
        <Tag x={50} y={214} text="Leather" />
        <Tag x={158} y={214} text="Thick cloth" />
        <Tag x={266} y={214} text="Thin" />
      </G>
    );
  },
};

/* ---------- Wipe over the top ---------- */

/** A point along the top of the sock, from the toes (0) to the shin (1). */
const alongTop = (p: number): [number, number] =>
  p < 0.6
    ? [lerp(84, 186, p / 0.6), lerp(144, 108, (p / 0.6) ** 1.4)]
    : [lerp(186, 206, (p - 0.6) / 0.4), lerp(108, 52, (p - 0.6) / 0.4)];

const WIPE_TAG: Record<School, string> = {
  hanafi: "Three fingers' width",
  maliki: 'Top and underneath',
  shafii: 'Over the top',
  hanbali: 'Toes to shin',
};

const wipe: Scene = {
  back: tiledFloor,
  seconds: 3.6,
  loops: 2,
  still: 0.82,
  draw: ({ t, school, wear }) => {
    const p = ease(clamp((t - 0.12) / 0.6));
    const [hx, hy] = alongTop(p);
    const trail = Array.from({ length: 13 }, (_, i) => alongTop((p * i) / 12));
    const line = (dy: number) =>
      trail.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y + dy}`).join(' ');
    const under = school === 'maliki';
    const ux = lerp(86, 236, p);
    const cloth = LOOKS[wear].cloth;
    return (
      <G>
        <Leg wear={wear} />
        <Khuff />
        {p > 0.02 ? (
          school === 'hanafi' ? (
            <G opacity={0.8}>
              {[3, 10, 17].map((dy) => (
                <Wet key={dy} d={line(dy)} width={5} />
              ))}
            </G>
          ) : (
            <Wet d={line(9)} width={14} />
          )
        ) : null}
        {under && p > 0.02 ? <Wet d={`M86 188 H${ux}`} width={8} /> : null}
        {under ? (
          <OpenHand
            x={ux}
            y={206}
            rotate={-90}
            scale={1.25}
            skin="#D69A6D"
            sleeve={cloth}
            spread={0.2}
          />
        ) : null}
        <OpenHand
          x={hx + 6}
          y={hy - 12}
          rotate={-118}
          scale={1.3}
          skin="#D69A6D"
          sleeve={cloth}
          spread={school === 'hanafi' ? 0.9 : 0.15}
        />
        {/* The Maliki hand underneath crosses the floor, so its label goes up top. */}
        <Tag x={under ? 92 : 110} y={under ? 34 : 216} text={WIPE_TAG[school]} />
      </G>
    );
  },
};

/* ---------- How long it lasts ---------- */

const Sun = ({ x, y, on }: { x: number; y: number; on: number }) => (
  <G opacity={0.25 + on * 0.75}>
    <Circle cx={x} cy={y} r={10} fill={GLOW} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <Path
        key={a}
        d={`M${x} ${y - 14} v-5`}
        stroke={GLOW}
        strokeWidth={3}
        strokeLinecap="round"
        transform={`rotate(${a} ${x} ${y})`}
      />
    ))}
  </G>
);
const Moon = ({ x, y, on }: { x: number; y: number; on: number }) => (
  <Path
    d={`M${x + 3} ${y - 11} A11 11 0 1 0 ${x + 9} ${y + 7} A8.5 8.5 0 1 1 ${x + 3} ${y - 11} Z`}
    fill="#5B6CC9"
    opacity={0.25 + on * 0.75}
  />
);
/** A day and its night, lit once counted. */
const Day = ({ x, y, on, k = 1 }: { x: number; y: number; on: number; k?: number }) => (
  <G transform={`translate(${x} ${y}) scale(${k})`}>
    <Rect x={-26} y={-22} width={52} height={44} rx={12} fill="#FFFFFF" opacity={0.7} />
    <Sun x={-11} y={0} on={on} />
    <Moon x={11} y={0} on={on} />
  </G>
);

const time: Scene = {
  back: plain(false),
  seconds: 5,
  loops: 1,
  still: 0.95,
  draw: ({ t, school }) => {
    const lit = (from: number) => clamp((t - from) / 0.1);
    if (school === 'maliki')
      return (
        <G>
          <G transform="translate(102 34) scale(0.5)">
            <Khuff />
          </G>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <Day key={i} x={34 + i * 42} y={160} k={0.76} on={lit(0.1 + i * 0.1)} />
          ))}
          <Path
            d="M0 160 H6 M314 160 H320"
            stroke="#9FB8AD"
            strokeWidth={3}
            strokeDasharray="2 4"
          />
          <Tag x={160} y={214} text="No time limit" />
        </G>
      );
    return (
      <G>
        <Tag x={70} y={70} text="At home" />
        <Day x={162} y={70} on={lit(0.1)} />
        <Tag x={70} y={150} text="Travelling" />
        {[0, 1, 2].map((i) => (
          <Day key={i} x={162 + i * 58} y={150} on={lit(0.4 + i * 0.16)} />
        ))}
        <SvgText
          x={160}
          y={214}
          fontSize={13}
          fontFamily={fonts.display}
          fill={INK}
          textAnchor="middle"
          opacity={0.8}
        >
          From when your wudu first breaks
        </SvgText>
      </G>
    );
  },
};

/* ---------- When it ends ---------- */

const OFF_TAG: Record<School, string> = {
  hanafi: 'Wash your feet',
  maliki: 'Wash them straight away',
  shafii: 'Wash your feet',
  hanbali: 'Do wudu again',
};

const takeOff: Scene = {
  back: washroom(),
  seconds: 4.6,
  loops: 1,
  still: 0.8,
  draw: ({ t, school, wear }) => {
    const off = ease(clamp(t / 0.34));
    const water = clamp((t - 0.42) * 4);
    const slide = track(
      [
        [0.45, 0],
        [0.9, 1],
      ],
      t,
    );
    return (
      <G>
        {water > 0 ? <Stream x={lerp(96, 206, slide)} to={lerp(138, 104, slide)} t={t} /> : null}
        <Leg wear={wear} />
        {water > 0 ? (
          <Wet
            d={`M74 163 Q150 162 ${lerp(92, 204, slide)} ${lerp(150, 112, slide)}`}
            width={16}
            on={water}
          />
        ) : null}
        <G
          transform={`translate(${lerp(0, -150, off)} ${lerp(0, -150, off)}) rotate(${lerp(0, -22, off)} 160 110)`}
          opacity={1 - clamp((t - 0.28) * 10)}
        >
          <Khuff />
        </G>
        <Tag x={160} y={222} text={OFF_TAG[school]} on={clamp((t - 0.4) * 6)} />
      </G>
    );
  },
};

export const SOCK_SCENES = {
  'sock-on': putOn,
  'sock-which': which,
  'sock-wipe': wipe,
  'sock-time': time,
  'sock-off': takeOff,
} satisfies Record<string, Scene>;
