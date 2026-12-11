import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Chapter, ChapterId } from '../content/world';
import { ADDITIONS, palm } from './additions';

type Colors = Chapter['colors'];
const STARS = [
  // Kept clear of the chapter title.
  [148, 48, 1.4],
  [196, 20, 2.3],
  [238, 52, 1.5],
  [292, 30, 2],
  [332, 62, 1.6],
  [318, 96, 1.3],
] as const;

const cypress = (x: number, y: number, k: number, c: string) => (
  <Path
    key={x}
    d={`M${x} ${y} C${x - 16 * k} ${y - 20 * k} ${x - 9 * k} ${y - 60 * k} ${x} ${y - 78 * k} C${x + 9 * k} ${y - 60 * k} ${x + 16 * k} ${y - 20 * k} ${x} ${y} Z`}
    fill={c}
  />
);
const house = (x: number, w: number, h: number, fill: string, dark: string, dome = false) => (
  <G key={`${x}-${w}`}>
    {dome ? (
      <Path
        d={`M${x + 4} ${184 - h} Q${x + w / 2} ${184 - h - w * 0.75} ${x + w - 4} ${184 - h} Z`}
        fill={dark}
      />
    ) : null}
    <Rect x={x} y={184 - h} width={w} height={h + 40} fill={fill} />
    <Path
      d={`M${x + w * 0.3} ${184 - h + 24} v-9 q${w * 0.2} -${w * 0.24} ${w * 0.4} 0 v9 Z`}
      fill={dark}
      opacity={0.75}
    />
  </G>
);

const LAND: Record<ChapterId, (c: Colors) => ReactNode> = {
  camp: (c) => (
    <G>
      <Circle cx={282} cy={78} r={44} fill="#FFF1BB" opacity={0.22} />
      <Circle cx={282} cy={78} r={36} fill="#FFF1BB" opacity={0.4} />
      <Circle cx={282} cy={78} r={30} fill="#FFF3C9" />
      <Path
        d="M0 134 Q46 108 87 129 T167 125 Q210 103 244 120 T360 111 V172 H0Z"
        fill="#E6B98A"
        opacity={0.65}
      />
      <Path d="M0 150 Q80 112 176 146 T360 128 V220 H0 Z" fill={c.land} />
      <G transform="translate(22 46) scale(0.74)">
        <Path d="M62 176 L112 96 L166 176 Z" fill="#F4EBDC" />
        <Path d="M112 96 L166 176 H136 Z" fill="#DCCBB2" />
        <Path d="M112 112 L97 176 H124 Z" fill="#8A4B22" />
        <Path d="M112 96 V84 L128 90 L112 94" fill="#C8442E" stroke="#8A4B22" strokeWidth={2.5} />
      </G>
      <Path d="M53 172L75 133m12 0 36 40" fill="none" stroke="#9B754B" strokeWidth={1.3} />
      {palm(318, 168, 1, c.landDark, '#2C7F4D')}
      <Path d="M0 178 Q120 150 230 176 T360 166 V220 H0 Z" fill={c.landDark} opacity={0.55} />
      <Path
        d="M153 167 Q123 177 162 186 T169 220 H224 Q244 197 188 184 T159 168Z"
        fill="#F3D59D"
        opacity={0.8}
      />
      <Path
        d="M9 194q21-7 36-4m222-2q19-5 36-2m-264 16q11-4 19-3"
        fill="none"
        stroke="#FFE7AF"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.65}
      />
    </G>
  ),
  belief: (c) => (
    <G>
      {STARS.map(([x, y, r]) => (
        <Circle key={x} cx={x} cy={y} r={r} fill="#FFFFFF" />
      ))}
      <Path d="M286 36 A26 26 0 1 0 310 76 A21 21 0 1 1 286 36 Z" fill="#FFE08A" />
      <Path d="M0 146 Q90 104 190 142 T360 122 V220 H0 Z" fill={c.land} />
      <G transform="translate(46 62) scale(0.66)">
        <Rect x={72} y={112} width={78} height={66} fill="#F2E7CF" />
        <Rect x={66} y={106} width={90} height={11} rx={4} fill="#CDB98F" />
        <Path d="M74 107 Q76 60 111 60 Q146 60 148 107 Z" fill="#FFC233" />
        <Path d="M108 61 L121 62 L126 106 H108 Z" fill="#2A1F6B" />
        <Path
          d="M112 84 L160 44 L171 57 L122 98 Z"
          fill="#8CC8EE"
          stroke="#174A69"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Path d="M101 178 V150 Q111 136 121 150 V178 Z" fill="#6B4700" />
        <Rect x={80} y={132} width={12} height={17} rx={6} fill="#FFC233" />
        <Rect x={130} y={132} width={12} height={17} rx={6} fill="#FFC233" />
      </G>
      <Path d="M0 178 Q110 152 220 178 T360 166 V220 H0 Z" fill={c.landDark} />
    </G>
  ),
  obligations: (c) => (
    <G>
      <Circle cx={92} cy={92} r={34} fill="#FFF3C9" />
      <Path
        d="M0 146 L64 104 L118 148 L182 92 L262 150 L316 112 L360 140 V220 H0 Z"
        fill={c.landDark}
        opacity={0.5}
      />
      <Path d="M0 158 Q96 128 196 154 T360 142 V220 H0 Z" fill={c.land} />
      <Path
        d="M150 220 Q236 196 196 174 Q166 160 214 150"
        stroke="#FFE7BF"
        strokeWidth={17}
        fill="none"
        strokeLinecap="round"
      />
      {palm(54, 180, 0.95, '#7A4522', '#2C7F4D')}
      {palm(88, 190, 0.7, '#7A4522', '#3B9560')}
      <Rect x={262} y={138} width={13} height={34} rx={4} fill="#F4EBDC" />
      <Path d="M262 148 H275" stroke={c.fill} strokeWidth={5} />
    </G>
  ),
  morals: (c) => (
    <G>
      <Circle cx={60} cy={56} r={25} fill="#FFF3C9" />
      {cypress(40, 170, 1.15, c.landDark)}
      {cypress(76, 172, 0.9, '#3B9560')}
      {cypress(322, 170, 1.2, c.landDark)}
      {cypress(288, 172, 0.85, '#3B9560')}
      <Rect x={0} y={132} width={360} height={46} fill="#F2D7B0" />
      <Path
        d="M0 132 h18 v-9 h18 v9 h18 v-9 h18 v9 h18 v-9 h18 v9 H252 v-9 h18 v9 h18 v-9 h18 v9 h18 v-9 h18 v9 h18 v10 H0 Z"
        fill="#DDB580"
      />
      <Path d="M136 178 V106 Q180 56 224 106 V178 Z" fill="#FFF6E6" />
      <Path d="M150 178 V112 Q180 78 210 112 V178 Z" fill="#8FDCC2" />
      <Path d="M166 178 q14 -26 28 0 Z" fill="#1670B0" opacity={0.6} />
      <Path d="M0 172 Q120 158 230 174 T360 168 V220 H0 Z" fill={c.land} />
      {[26, 62, 104, 244, 282, 334].map((x, i) => (
        <Circle
          key={x}
          cx={x}
          cy={186 + (i % 3) * 7}
          r={5}
          fill={['#F27A8A', '#FFC233', '#FFFFFF'][i % 3]}
        />
      ))}
    </G>
  ),
  prophet: (c) => (
    <G>
      <Circle cx={296} cy={54} r={26} fill="#FFFFFF" opacity={0.85} />
      <Path
        d="M0 140 L70 96 L150 142 L232 100 L360 146 V220 H0 Z"
        fill={c.landDark}
        opacity={0.4}
      />
      {house(18, 52, 46, '#EBCB97', c.landDark)}
      {house(64, 44, 70, '#F7E2BC', c.landDark)}
      {house(104, 58, 50, '#E2B878', c.landDark, true)}
      {house(158, 46, 84, '#F7E2BC', c.landDark)}
      {house(200, 60, 54, '#EBCB97', c.landDark)}
      {house(256, 42, 72, '#F1D5A5', c.landDark, true)}
      {house(294, 54, 44, '#E2B878', c.landDark)}
      {palm(150, 188, 0.75, '#7A4522', '#3B9560')}
      <Path d="M0 180 Q120 166 230 182 T360 174 V220 H0 Z" fill={c.land} />
    </G>
  ),
  quran: (c) => (
    <G>
      <Rect x={0} y={0} width={360} height={220} fill={c.sky} />
      {[14, 130, 246].map((x) => (
        <G key={x}>
          <Path d={`M${x} 180 V103 Q${x + 50} 47 ${x + 100} 103 V180 Z`} fill="#F2E7CF" />
          <Path d={`M${x + 9} 180 V107 Q${x + 50} 61 ${x + 91} 107 V180 Z`} fill="#7A4A22" />
          {[121, 142, 163].map((y, row) => (
            <G key={y}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Rect
                  key={i}
                  x={x + 16 + i * 11.6}
                  y={y - 12 + ((i + row) % 3) * 2}
                  width={9}
                  height={14 - ((i + row) % 3) * 2}
                  rx={1.5}
                  fill={['#C8442E', '#FFC233', '#0B7A63', '#8CC8EE', '#EBE5FC'][(i * 2 + row) % 5]}
                />
              ))}
              <Rect x={x + 11} y={y + 2} width={78} height={5} fill="#5A3213" />
            </G>
          ))}
        </G>
      ))}
      <Path d="M0 178 H360 V220 H0 Z" fill={c.landDark} />
    </G>
  ),
  everyday: (c) => (
    <G>
      <Circle cx={70} cy={50} r={22} fill="#FFF3C9" />
      <Rect x={0} y={96} width={360} height={90} fill={c.landDark} opacity={0.35} />
      {[
        [16, '#C8442E'],
        [132, '#1670B0'],
        [248, '#0B7A63'],
      ].map(([x0, color]) => {
        const x = Number(x0);
        return (
          <G key={x}>
            <Rect x={x + 5} y={112} width={5} height={70} fill="#7A4522" />
            <Rect x={x + 88} y={112} width={5} height={70} fill="#7A4522" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Path
                key={i}
                d={`M${x + i * 16.4} 88 h16.4 v28 q-8.2 11 -16.4 0 Z`}
                fill={i % 2 ? '#FFF6E6' : String(color)}
              />
            ))}
            <Rect x={x + 2} y={148} width={94} height={34} rx={3} fill="#B4662A" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Circle
                key={i}
                cx={x + 15 + i * 17}
                cy={146}
                r={8}
                fill={['#FF9F55', '#C8442E', '#8CC66A'][(i + x) % 3]}
              />
            ))}
          </G>
        );
      })}
      <Path d="M0 180 H360 V220 H0 Z" fill={c.land} />
    </G>
  ),
};

/** A chapter's place. Fills its width; the sky stretches and the land stays on the ground. */
export function Scene({
  chapter,
  height,
  built = [],
  children,
}: {
  chapter: Chapter;
  height: number;
  /** Units whose chest is open. Each one has left something here. */
  built?: string[];
  children?: ReactNode;
}) {
  const c = chapter.colors;
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: c.sky }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 360 220" preserveAspectRatio="xMidYMax slice">
          <Defs>
            <LinearGradient id={`sky-${chapter.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.sky} />
              <Stop offset="0.8" stopColor={c.skyLow} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={-400} width={360} height={401} fill={c.sky} />
          <Rect width={360} height={220} fill={`url(#sky-${chapter.id})`} />
          {LAND[chapter.id](c)}
          {Object.keys(ADDITIONS)
            .filter((id) => built.includes(id) && chapter.units.some((u) => u.id === id))
            .map((id) => (
              <G key={id}>{ADDITIONS[id]!()}</G>
            ))}
          <Ellipse cx={180} cy={232} rx={260} ry={14} fill={c.landDark} opacity={0.35} />
        </Svg>
      </View>
      {children}
    </View>
  );
}
