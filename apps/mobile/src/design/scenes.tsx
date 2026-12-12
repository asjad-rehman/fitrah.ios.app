import { useState } from 'react';
import type { ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Chapter, ChapterId } from '../content/world';
import { ADDITIONS, palm } from './additions';

type Colors = Chapter['colors'];
// Every scene keeps the same zones (viewBox units, 360 x 220), so titles, the host and the
// sun never sit on top of each other on any phone:
//   title      x 0-220,   y 0-86   (sky only, nothing with contrast)
//   host       x 228-350, y 76-205 (low ground only, nothing tall)
//   sky object x 250-340, y 8-66   (sun, moon, window)
//   landmark   x 30-226,  y 96-196
const STARS = [
  [214, 30, 1.1],
  [236, 14, 1.6],
  [262, 72, 1.2],
  [330, 16, 2.1],
  [348, 60, 1.5],
  [208, 104, 1.4],
  [24, 102, 1.1],
  [92, 112, 1],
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
/** A soft sun with two halos. */
const sun = (x: number, y: number, r: number, fill = '#FFF3C9') => (
  <G>
    <Circle cx={x} cy={y} r={r * 1.9} fill={fill} opacity={0.16} />
    <Circle cx={x} cy={y} r={r * 1.4} fill={fill} opacity={0.3} />
    <Circle cx={x} cy={y} r={r} fill={fill} />
  </G>
);
const bird = (x: number, y: number, k: number, c: string) => (
  <Path
    key={`${x}-${y}`}
    d={`M${x - 6 * k} ${y - 2 * k} Q${x - 3 * k} ${y - 5 * k} ${x} ${y} Q${x + 3 * k} ${y - 5 * k} ${x + 6 * k} ${y - 2 * k}`}
    stroke={c}
    strokeWidth={1.6}
    strokeLinecap="round"
    fill="none"
  />
);
const LAND: Record<ChapterId, (c: Colors) => ReactNode> = {
  // Sunrise at base camp: the trail leaves the tent and runs towards the rising sun.
  camp: (c) => (
    <G>
      {sun(180, 140, 26)}
      {bird(204, 98, 1, '#9A5B22')}
      {bird(218, 90, 0.75, '#9A5B22')}
      <Path
        d="M0 126 C40 116 80 118 120 128 S200 136 240 124 S320 108 360 118 V220 H0 Z"
        fill="#F2C690"
      />
      <Path
        d="M0 150 C50 136 110 140 160 152 S260 160 300 146 S340 138 360 140 V220 H0 Z"
        fill={c.land}
      />
      {palm(20, 158, 0.82, c.landDark, '#2C7F4D')}
      <Ellipse cx={86} cy={171} rx={50} ry={5} fill={c.landDark} opacity={0.35} />
      <Path d="M44 170 L86 106 L128 170 Z" fill="#F7EEDF" />
      <Path d="M86 106 L128 170 H106 Z" fill="#DCCBB2" />
      <Path d="M86 124 L72 170 H100 Z" fill="#8A4B22" />
      <Path d="M86 124 L100 170 H93 Z" fill="#6B3818" />
      <Path d="M86 106 V94" stroke="#8A4B22" strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M86 94 L103 99 L86 104 Z" fill="#C8442E" />
      <Path
        d="M58 148 L30 172 M114 148 L142 172"
        stroke="#9B754B"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <Path d="M28 169 v6 M144 169 v6" stroke="#6B3818" strokeWidth={2.5} strokeLinecap="round" />
      <Path
        d="M150 220 C168 204 196 198 198 186 C200 176 182 172 184 160 C185 154 190 150 193 147 L197 147 C197 151 196 156 197 160 C198 170 222 176 224 188 C226 202 206 210 214 220 Z"
        fill="#F6DCA8"
        opacity={0.9}
      />
      <Path
        d="M0 184 C60 174 120 180 160 192 S280 198 360 182 V220 H0 Z"
        fill={c.landDark}
        opacity={0.5}
      />
      <Path
        d="M12 196q8-9 14-1m4 1q5-8 10-1m200 8q8-9 14-1m4 1q5-8 10-1"
        fill="none"
        stroke="#9A6A2C"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M262 168q19-5 36-2m-170 30q11-4 19-3"
        fill="none"
        stroke="#FFE7AF"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.7}
      />
    </G>
  ),
  belief: (c) => (
    <G>
      {STARS.map(([x, y, r]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFFFFF" />
      ))}
      <Path d="M282 12 A26 26 0 1 0 306 52 A21 21 0 1 1 282 12 Z" fill="#FFE08A" />
      <Path d="M0 146 Q90 108 190 142 T360 124 V220 H0 Z" fill={c.land} />
      <G transform="translate(70 60) scale(0.64)">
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
      {sun(298, 38, 20)}
      <Path
        d="M0 146 L64 108 L118 148 L182 100 L262 150 L316 116 L360 140 V220 H0 Z"
        fill={c.landDark}
        opacity={0.45}
      />
      <Path d="M0 158 Q96 128 196 154 T360 142 V220 H0 Z" fill={c.land} />
      <Path
        d="M120 220 Q214 202 178 178 Q150 162 188 146"
        stroke="#FFE7BF"
        strokeWidth={15}
        fill="none"
        strokeLinecap="round"
      />
      {palm(50, 182, 0.95, '#7A4522', '#2C7F4D')}
      {palm(86, 190, 0.7, '#7A4522', '#3B9560')}
      <Rect x={150} y={176} width={10} height={24} rx={3} fill="#F4EBDC" />
      <Path d="M150 183 H160" stroke={c.fill} strokeWidth={4} />
    </G>
  ),
  morals: (c) => (
    <G>
      {sun(304, 34, 17)}
      <Rect x={0} y={132} width={360} height={46} fill="#F2D7B0" />
      <Path
        d="M0 132 h18 v-9 h18 v9 h18 v-9 h18 v9 h18 v-9 h18 v9 H252 v-9 h18 v9 h18 v-9 h18 v9 h18 v-9 h18 v9 h18 v10 H0 Z"
        fill="#DDB580"
      />
      <Path d="M136 184 V114 Q180 66 224 114 V184 Z" fill="#FFF6E6" />
      <Path d="M150 184 V120 Q180 88 210 120 V184 Z" fill="#8FDCC2" />
      <Path d="M166 184 q14 -26 28 0 Z" fill="#1670B0" opacity={0.6} />
      {cypress(30, 182, 1.05, c.landDark)}
      {cypress(64, 182, 0.85, '#3B9560')}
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
      {sun(318, 30, 15, '#FFF8E6')}
      <Path
        d="M0 140 L70 100 L150 142 L232 106 L360 146 V220 H0 Z"
        fill={c.landDark}
        opacity={0.4}
      />
      {house(14, 52, 46, '#EBCB97', c.landDark)}
      {house(60, 44, 66, '#F7E2BC', c.landDark)}
      {house(100, 58, 50, '#E2B878', c.landDark, true)}
      {house(154, 46, 78, '#F7E2BC', c.landDark)}
      {house(196, 52, 54, '#EBCB97', c.landDark)}
      {house(246, 48, 36, '#F1D5A5', c.landDark, true)}
      {house(292, 60, 28, '#E2B878', c.landDark)}
      {palm(146, 188, 0.75, '#7A4522', '#3B9560')}
      <Path d="M0 180 Q120 166 230 182 T360 174 V220 H0 Z" fill={c.land} />
    </G>
  ),
  quran: (c) => (
    <G>
      <Rect x={0} y={0} width={360} height={220} fill={c.sky} />
      <Path d="M266 68 V36 Q296 2 326 36 V68 Z" fill="#F2E7CF" />
      <Path d="M273 66 V38 Q296 12 319 38 V66 Z" fill="#0E3D66" />
      <Path d="M300 26 A9 9 0 1 0 308 42 A7 7 0 1 1 300 26 Z" fill="#FFE08A" />
      <Circle cx={284} cy={50} r={1.3} fill="#FFFFFF" />
      <Circle cx={310} cy={56} r={1} fill="#FFFFFF" />
      <Rect x={262} y={66} width={68} height={6} rx={2} fill="#CDB98F" />
      {[14, 124].map((x) => (
        <G key={x}>
          <Path d={`M${x} 184 V124 Q${x + 50} 68 ${x + 100} 124 V184 Z`} fill="#F2E7CF" />
          <Path d={`M${x + 9} 184 V128 Q${x + 50} 82 ${x + 91} 128 V184 Z`} fill="#7A4A22" />
          {[138, 156, 174].map((y, row) => (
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
      <Path d="M0 178 H360" stroke={c.land} strokeWidth={3} />
    </G>
  ),
  everyday: (c) => (
    <G>
      {sun(304, 36, 17)}
      <Rect x={0} y={108} width={360} height={80} fill={c.landDark} opacity={0.3} />
      {[
        [10, '#C8442E'],
        [136, '#1670B0'],
      ].map(([x0, color]) => {
        const x = Number(x0);
        return (
          <G key={x}>
            <Rect x={x + 5} y={124} width={5} height={64} fill="#7A4522" />
            <Rect x={x + 88} y={124} width={5} height={64} fill="#7A4522" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Path
                key={i}
                d={`M${x + i * 16.4} 100 h16.4 v28 q-8.2 11 -16.4 0 Z`}
                fill={i % 2 ? '#FFF6E6' : String(color)}
              />
            ))}
            <Rect x={x + 2} y={158} width={94} height={30} rx={3} fill="#B4662A" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Circle
                key={i}
                cx={x + 15 + i * 17}
                cy={156}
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

/**
 * A chapter's place. Fills its width; the sky stretches and the land stays on the ground.
 * `height` is a minimum: on wider phones the scene grows so the whole drawing shows.
 */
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
  const screen = useWindowDimensions().width;
  const [width, setWidth] = useState(screen);
  // Never shorter than the drawing at this width, so the sky, the sun and the title zone are
  // never cropped off the top. Very wide screens (tablets) still crop rather than grow huge.
  const shown = Math.max(height, Math.ceil((Math.min(width, 520) * 220) / 360));
  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ height: shown, overflow: 'hidden', backgroundColor: c.sky }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: shown }}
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
