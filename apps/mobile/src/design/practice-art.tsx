import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

export type PracticeKind = 'wudu' | 'salah' | 'ramadan';
export const PRACTICE_COLORS = {
  wudu: { fill: '#1670B0', edge: '#0E4F7E', soft: '#DDF0FC' },
  salah: { fill: '#0B7A63', edge: '#075445', soft: '#D9F2EB' },
  ramadan: { fill: '#6544C4', edge: '#472D92', soft: '#EBE5FC' },
} as const;

export type PracticeCover = 'earth' | 'bed' | 'road' | 'socks';

/** The leather sock from the wiping guide, toes on the left. */
const KHUFF =
  'M198 34 H268 V120 Q280 148 274 168 Q268 186 240 186 H82 Q54 186 54 166 Q56 146 82 140 Q146 132 180 104 Q196 86 198 34 Z';

const COVERS: Record<PracticeCover, ReactNode> = {
  earth: (
    <G>
      <Circle cx={286} cy={34} r={17} fill="#FFD98A" />
      <Path d="M0 74 Q80 46 176 72 T340 58 V130 H0 Z" fill="#EBC391" />
      <Path d="M0 104 Q110 78 210 102 T340 98 V130 H0 Z" fill="#C98A4B" />
      <Path d="M112 108 Q168 46 232 108 Z" fill="#9C6430" />
      <Path
        d="M136 92 Q168 62 204 92"
        stroke="#E2B57C"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M30 36 H62 Q72 36 72 47 V56" stroke="#A9DCFF" strokeWidth={11} fill="none" />
      <Path d="M34 20 H50" stroke="#A9DCFF" strokeWidth={7} strokeLinecap="round" />
      {[92, 248, 282, 40].map((x, i) => (
        <Circle key={x} cx={x} cy={114 + (i % 2) * 7} r={4} fill="#9C6430" />
      ))}
    </G>
  ),
  bed: (
    <G>
      <Rect x={24} y={12} width={72} height={52} rx={12} fill="#075445" />
      <Path d="M62 24 A15 15 0 1 0 75 48 A12 12 0 1 1 62 24 Z" fill="#FFE08A" />
      <Path d="M0 118 H340 V130 H0 Z" fill="#075445" />
      <Path d="M112 120 V48 M302 120 V78" stroke="#8A5A00" strokeWidth={9} strokeLinecap="round" />
      <Rect x={112} y={84} width={190} height={26} rx={10} fill="#FFFFFF" />
      <Rect x={120} y={64} width={54} height={26} rx={13} fill="#DDF0FC" />
      <Path d="M168 110 V82 Q172 70 190 70 H296 Q306 72 306 84 V110 Z" fill="#FF9A1F" />
      <Path d="M168 92 H306" stroke="#FFC233" strokeWidth={7} />
      <Rect x={40} y={92} width={46} height={26} rx={6} fill="#8A5A00" />
      {/* A glass of water and a book on the bedside table. */}
      <Path d="M52 74 H66 L64 92 H54 Z" fill="#DDF0FC" opacity={0.7} />
      <Path d="M53 81 H65 L64 92 H54 Z" fill="#A9DCFF" />
      <Path d="M52 74 H66" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
      <Rect x={70} y={85} width={13} height={7} rx={1.5} fill="#C8442E" />
      <Rect x={71} y={82} width={11} height={4} rx={1.5} fill="#FFC233" />
    </G>
  ),
  socks: (
    <G>
      <Path d="M0 112 H340 V130 H0 Z" fill="#0E4F7E" />
      <G transform="translate(92 38) scale(0.42)">
        <Path d={KHUFF} fill="#6B4123" />
        <Rect x={194} y={28} width={78} height={13} rx={5} fill="#4F2F18" />
      </G>
      <G transform="translate(138 42) scale(0.42)">
        <Path d={KHUFF} fill="#8C5A32" />
        <Path
          d="M92 148 Q150 140 186 112 Q204 92 206 46"
          stroke="#E2BE92"
          strokeWidth={4}
          strokeDasharray="8 8"
          fill="none"
        />
        <Path
          d="M84 144 Q150 134 184 106 Q200 88 204 52"
          stroke="#A9DCFF"
          strokeWidth={16}
          strokeLinecap="round"
          fill="none"
          opacity={0.7}
        />
        <Rect x={194} y={28} width={78} height={13} rx={5} fill="#6B4123" />
      </G>
      {[
        [56, 52, 1],
        [80, 78, 0.7],
        [274, 54, 0.9],
        [296, 82, 0.6],
      ].map(([x, y, k]) => (
        <Path
          key={x}
          d={`M${x} ${y - 14 * k} C${x + 4 * k} ${y - 4 * k} ${x + 9 * k} ${y} ${x + 9 * k} ${y + 6 * k} A${9 * k} ${8 * k} 0 0 1 ${x - 9 * k} ${y + 6 * k} C${x - 9 * k} ${y} ${x - 4 * k} ${y - 4 * k} ${x} ${y - 14 * k} Z`}
          fill="#A9DCFF"
        />
      ))}
    </G>
  ),
  road: (
    <G>
      <Circle cx={52} cy={34} r={16} fill="#FFD98A" />
      <Path d="M0 84 Q70 34 150 78 Q230 26 340 80 V130 H0 Z" fill="#075445" />
      <Path d="M146 76 L158 76 L262 130 H76 Z" fill="#F2E7CF" />
      <Path
        d="M152 82 V90 M155 98 V108 M160 116 V128"
        stroke="#8A7A66"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Path d="M256 120 V70" stroke="#8A5A00" strokeWidth={7} strokeLinecap="round" />
      <Path d="M228 50 H284 L298 62 L284 74 H228 Z" fill="#FFC233" />
      <Rect x={34} y={84} width={54} height={38} rx={9} fill="#C8442E" />
      <Path d="M50 84 V76 H72 V84 M34 100 H88" stroke="#FFC233" strokeWidth={4.5} fill="none" />
    </G>
  ),
};

/** Still pictures of things, never of people at worship. */
export function PracticeArt({
  kind,
  cover,
  height = 130,
}: {
  kind: PracticeKind;
  cover?: PracticeCover;
  height?: number;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height, backgroundColor: PRACTICE_COLORS[kind].fill, overflow: 'hidden' }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 340 130" preserveAspectRatio="xMidYMax slice">
        {cover ? (
          COVERS[cover]
        ) : kind === 'wudu' ? (
          <G>
            <Path d="M0 96 Q85 82 170 96 T340 96 V130 H0 Z" fill="#0E4F7E" />
            <Path d="M92 92 Q96 122 136 122 H192 Q232 122 236 92 Z" fill="#F2E7CF" />
            <Path d="M86 84 H242 V95 H86 Z" fill="#FFFFFF" />
            <Path d="M244 44 Q280 34 292 62 L284 112 H250 Z" fill="#FFC233" />
            <Path
              d="M248 60 Q220 60 208 34"
              stroke="#FFC233"
              strokeWidth={11}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M290 58 Q316 62 304 90 Q298 98 288 96"
              stroke="#C98A00"
              strokeWidth={7}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d="M204 38 Q190 56 194 84"
              stroke="#A9DCFF"
              strokeWidth={8}
              strokeLinecap="round"
              fill="none"
            />
            {[
              [120, 40, 1],
              [152, 22, 0.7],
              [66, 58, 0.8],
              [40, 30, 1.1],
            ].map(([x, y, k]) => (
              <Path
                key={x}
                transform={`translate(${x} ${y}) scale(${k})`}
                d="M0 -16 C4 -6 11 -2 11 6 A11 10 0 0 1 -11 6 C-11 -2 -4 -6 0 -16 Z"
                fill="#8CC8EE"
              />
            ))}
          </G>
        ) : kind === 'salah' ? (
          <G>
            <Path d="M98 130 V62 Q170 -22 242 62 V130 Z" fill="#075445" />
            <Path d="M116 130 V68 Q170 2 224 68 V130 Z" fill="#12997D" />
            <Path d="M130 74 L210 74 L236 130 H104 Z" fill="#C8442E" />
            <Path
              d="M140 81 L200 81 L220 130 H120 Z"
              fill="none"
              stroke="#FFC233"
              strokeWidth={3.5}
            />
            <Path d="M170 88 Q184 98 184 112 V130 H156 V112 Q156 98 170 88 Z" fill="#FFC233" />
            <Path d="M170 14 V32" stroke="#FFC233" strokeWidth={3} />
            <Path d="M160 32 H180 L176 50 H164 Z" fill="#FFF0C2" />
            {[
              [40, 46],
              [66, 84],
              [290, 40],
              [304, 92],
            ].map(([x, y]) => (
              <Path
                key={x}
                transform={`translate(${x} ${y})`}
                d="M0 -13 L4 -4 L13 0 L4 4 L0 13 L-4 4 L-13 0 L-4 -4 Z"
                fill="#12997D"
              />
            ))}
          </G>
        ) : (
          <G>
            {[
              [34, 30],
              [78, 62],
              [120, 22],
              [214, 34],
              [300, 24],
              [322, 66],
            ].map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={2.6} fill="#FFFFFF" />
            ))}
            {/* Smaller, so the moon clears both the plate of dates and the top edge, which short cards crop. */}
            <G transform="translate(50 10) scale(0.72)">
              <Path d="M180 12 A38 38 0 1 0 216 70 A31 31 0 1 1 180 12 Z" fill="#FFE08A" />
            </G>
            <Path d="M0 108 Q90 92 180 106 T340 100 V130 H0 Z" fill="#472D92" />
            <Path d="M52 0 V34 M262 0 V24" stroke="#FFC233" strokeWidth={2.5} />
            {[
              [52, 34],
              [262, 24],
            ].map(([x, y]) => (
              <G key={x} transform={`translate(${x} ${y})`}>
                <Path d="M-12 8 Q0 -6 12 8 Z" fill="#FFC233" />
                <Path
                  d="M-14 8 H14 L10 38 H-10 Z"
                  fill="#FFF0C2"
                  stroke="#FFC233"
                  strokeWidth={3}
                />
                <Path
                  d="M0 16 C3 22 6 23 6 28 A6 5 0 0 1 -6 28 C-6 23 -3 22 0 16 Z"
                  fill="#FF9A1F"
                />
              </G>
            ))}
            <Rect x={136} y={100} width={64} height={7} rx={3.5} fill="#FFFFFF" />
            <Path d="M148 100 Q152 88 160 92 Q166 84 173 92 Q182 88 188 100 Z" fill="#8A4B22" />
          </G>
        )}
      </Svg>
    </View>
  );
}
