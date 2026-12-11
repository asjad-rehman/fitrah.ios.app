import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

export type PracticeKind = 'wudu' | 'salah' | 'ramadan';
export const PRACTICE_COLORS = {
  wudu: { fill: '#1670B0', edge: '#0E4F7E', soft: '#DDF0FC' },
  salah: { fill: '#0B7A63', edge: '#075445', soft: '#D9F2EB' },
  ramadan: { fill: '#6544C4', edge: '#472D92', soft: '#EBE5FC' },
} as const;

/** Still pictures of things, never of people at worship. */
export function PracticeArt({ kind, height = 130 }: { kind: PracticeKind; height?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height, backgroundColor: PRACTICE_COLORS[kind].fill, overflow: 'hidden' }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 340 130" preserveAspectRatio="xMidYMax slice">
        {kind === 'wudu' ? (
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
            <Path d="M180 12 A38 38 0 1 0 216 70 A31 31 0 1 1 180 12 Z" fill="#FFE08A" />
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
