import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/**
 * What finishing a unit leaves behind in its place, drawn over the scene for good.
 * Keys are unit ids, and the order here is the order they are drawn, back to front.
 * The same thing is said in words in `chest.adds` (content/world.ts).
 */
const WOOD = '#7A4522';
const GLOW = '#FFD75E';
const STONE = '#F4EBDC';
const STONE_DARK = '#CDB98F';

export const palm = (x: number, y: number, k: number, trunk: string, leaf: string) => (
  <G key={`${x}`} transform={`translate(${x} ${y}) scale(${k})`}>
    <Path d="M0 0 Q5 -28 2 -54" stroke={trunk} strokeWidth={6} strokeLinecap="round" fill="none" />
    <Path
      d="M2 -54 Q-20 -66 -32 -48 M2 -54 Q-12 -76 -30 -70 M2 -54 Q4 -78 22 -78 M2 -54 Q22 -66 36 -48 M2 -54 Q14 -50 22 -34 M2 -54 Q-10 -48 -16 -34"
      stroke={leaf}
      strokeWidth={6.5}
      strokeLinecap="round"
      fill="none"
    />
  </G>
);

const well = (x: number, y: number, roof: string) => (
  <G transform={`translate(${x} ${y})`}>
    <Path d="M-13 -8 V-34 M13 -8 V-34" stroke={WOOD} strokeWidth={4} />
    <Path d="M-20 -32 L0 -48 L20 -32 Z" fill={roof} />
    <Path d="M0 -34 V-18" stroke={WOOD} strokeWidth={2} />
    <Path d="M-5 -20 H5 L3.5 -11 H-3.5 Z" fill="#B4662A" />
    <Path d="M-17 -10 V4 Q0 12 17 4 V-10 Z" fill={STONE} />
    <Ellipse cx={0} cy={-10} rx={17} ry={5} fill={STONE_DARK} />
    <Ellipse cx={0} cy={-9.5} rx={12} ry={3} fill="#1670B0" />
  </G>
);

const lampPost = (x: number, y: number) => (
  <G key={x}>
    <Circle cx={x} cy={y - 25} r={11} fill={GLOW} opacity={0.28} />
    <Path d={`M${x} ${y} V${y - 20}`} stroke={STONE_DARK} strokeWidth={3} strokeLinecap="round" />
    <Rect x={x - 4} y={y - 30} width={8} height={11} rx={3} fill={GLOW} />
  </G>
);

const dove = (x: number, y: number, flip = false) => (
  <G key={x} transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <Path d="M-11 -2 L-5 -5 Q-2 -11 4 -10 Q9 -10 8 -5 Q7 1 0 1 Q-5 1 -11 -2 Z" fill="#FFFFFF" />
    <Path d="M8 -8 L12 -6.5 L8 -5.5 Z" fill="#E0A010" />
    <Path d="M-4 -3 Q0 -8 4 -4 Q1 -1 -4 -3 Z" fill="#D8DEE4" />
    <Circle cx={5.6} cy={-7.6} r={0.9} fill="#1B1450" />
  </G>
);

const rose = (x: number, y: number, r: number) => (
  <G key={`${x}-${y}`}>
    <Circle cx={x} cy={y} r={r} fill="#D6456B" />
    <Path
      d={`M${x - r * 0.45} ${y} Q${x} ${y - r * 0.7} ${x + r * 0.45} ${y}`}
      stroke="#FFD0DB"
      strokeWidth={1.3}
      strokeLinecap="round"
      fill="none"
    />
  </G>
);

export const ADDITIONS: Record<string, () => ReactNode> = {
  'camp-1': () => (
    <G>
      <Ellipse cx={182} cy={180} rx={34} ry={9} fill={GLOW} opacity={0.35} />
      <Path
        d="M168 184 L197 176 M168 176 L197 184"
        stroke={WOOD}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Path
        d="M182 146 Q198 162 192 174 Q187 181 182 181 Q173 181 171 172 Q170 164 177 160 Q182 155 182 146 Z"
        fill="#F2683C"
      />
      <Path d="M183 162 Q190 170 186 176 Q182 180 178 176 Q175 170 183 162 Z" fill={GLOW} />
    </G>
  ),

  'belief-1': () => (
    <G>
      <Path
        d="M178 94 L200 79 L222 92 L248 82 M222 92 L230 112"
        stroke="#BFD9FF"
        strokeWidth={1.6}
        fill="none"
      />
      {[
        [178, 94, 2.6],
        [200, 79, 3.4],
        [222, 92, 2.6],
        [248, 82, 3.2],
        [230, 112, 2.4],
      ].map(([x, y, r]) => (
        <Circle key={x} cx={x} cy={y} r={r} fill="#FFF3C9" />
      ))}
    </G>
  ),
  'belief-2': () => (
    <G>
      <Path
        d="M206 152 L196 176 M206 152 L217 176 M206 152 V176"
        stroke="#CDB98F"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Path
        d="M190 156 L226 130 L233 140 L197 165 Z"
        fill="#FFC233"
        stroke="#9A6A00"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M226 130 L233 140" stroke="#FFF3C9" strokeWidth={4} strokeLinecap="round" />
    </G>
  ),
  'belief-3': () => (
    <G>
      {lampPost(26, 192)}
      {lampPost(62, 186)}
      {lampPost(162, 190)}
      {lampPost(98, 190)}
    </G>
  ),
  'belief-4': () => (
    <G>
      <Path d="M276 10 L222 34 L225 39 Z" fill="#FFF3C9" opacity={0.75} />
      <Path
        d="M221 29 L224 34 L230 35 L226 39 L227 45 L221 42 L215 45 L216 39 L212 35 L218 34 Z"
        fill="#FFE08A"
      />
    </G>
  ),
  'belief-5': () => (
    <G>
      {[
        [38, 196, '#E9B7FF'],
        [84, 198, '#8CC8EE'],
        [128, 194, '#FFFFFF'],
        [186, 196, '#E9B7FF'],
        [222, 198, '#8CC8EE'],
      ].map(([x0, y0, fill]) => {
        const [x, y] = [Number(x0), Number(y0)];
        return (
          <G key={x}>
            <Circle cx={x} cy={y - 14} r={11} fill={String(fill)} opacity={0.2} />
            <Path d={`M${x} ${y} V${y - 12}`} stroke="#12997D" strokeWidth={2.6} />
            {[0, 72, 144, 216, 288].map((turn) => (
              <Ellipse
                key={turn}
                cx={x}
                cy={y - 19}
                rx={2.7}
                ry={4.6}
                fill={String(fill)}
                transform={`rotate(${turn} ${x} ${y - 14})`}
              />
            ))}
            <Circle cx={x} cy={y - 14} r={2.4} fill={GLOW} />
          </G>
        );
      })}
    </G>
  ),

  'obligations-2': () => (
    <G>
      <Rect x={104} y={122} width={62} height={38} fill="#F4EBDC" />
      <Path
        d="M100 122 h10 v-7 h10 v7 h10 v-7 h10 v7 h10 v-7 h10 v7 h10 v6 H100 Z"
        fill="#DCCBB2"
      />
      <Path d="M125 160 V144 Q135 131 145 144 V160 Z" fill="#8A4B22" />
      <Path
        d="M111 144 V138 Q115 133 119 138 V144 Z M151 144 V138 Q155 133 159 138 V144 Z"
        fill={GLOW}
      />
      <Path d="M135 115 V92" stroke={WOOD} strokeWidth={2.5} />
      <Path d="M135 93 L154 99 L135 105 Z" fill="#0B7A63" />
    </G>
  ),
  'obligations-1': () => well(128, 184, '#C8442E'),
  // Between the road and where the camel stands, so it is never hidden.
  // Pitched where the caravan road ends, clear of the host on the right.
  'obligations-3': () => (
    <G transform="translate(-40 -2)">
      <Circle cx={234} cy={154} r={27} fill={GLOW} opacity={0.28} />
      <Path d="M210 172 L234 134 L258 172 Z" fill="#F4EBDC" />
      <Path d="M219 158 L234 134 L249 158 L243 172 H225 Z" fill="#0B7A63" />
      <Path d="M226 172 L234 149 L242 172 Z" fill="#FFE08A" />
      <Path d="M234 134 V127 M210 172 L204 176 M258 172 L264 176" stroke={WOOD} strokeWidth={2.2} />
      <Circle cx={234} cy={163} r={3} fill="#FF9A1F" />
    </G>
  ),

  // Climbing the right pillar of the gate, clear of the host.
  'morals-3': () => (
    <G>
      <Path
        d="M214 178 Q208 158 222 146 Q232 138 226 126 M232 178 Q240 160 232 148 M18 178 Q26 160 16 146 Q10 138 18 126"
        stroke="#2C7F4D"
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      {rose(216, 164, 6)}
      {rose(224, 148, 5.5)}
      {rose(227, 130, 6)}
      {rose(236, 164, 5)}
      {rose(22, 164, 6)}
      {rose(15, 146, 5.5)}
      {rose(18, 130, 5)}
    </G>
  ),
  'morals-1': () => (
    <G>
      <Path d="M110 184 V152" stroke={WOOD} strokeWidth={7} strokeLinecap="round" />
      <Path
        d="M110 106 Q132 104 136 126 Q146 146 126 156 Q110 164 95 156 Q74 148 84 126 Q88 106 110 106 Z"
        fill="#3B9560"
      />
      <Path
        d="M96 120 Q104 112 114 113"
        stroke="#8CC66A"
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      {[
        [98, 134],
        [116, 126],
        [126, 142],
        [108, 148],
        [92, 147],
      ].map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={5.4} fill="#FF9F55" stroke="#E0761E" strokeWidth={1} />
      ))}
    </G>
  ),
  'morals-2': () => (
    <G>
      <Path
        d="M162 172 V186 M198 172 V186"
        stroke="#5A3213"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M160 156 V172 M200 156 V172"
        stroke="#5A3213"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Rect x={156} y={153} width={48} height={7} rx={3} fill="#B4662A" />
      <Rect x={153} y={167} width={54} height={8} rx={3} fill="#B4662A" />
    </G>
  ),

  'prophet-1': () => (
    <G>
      {[
        [44, 157],
        [86, 133],
        [133, 153],
        [181, 119],
        [230, 149],
        [277, 131],
        [321, 159],
      ].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={15} fill={GLOW} opacity={0.35} />
          <Path
            d={`M${x! - 6} ${y! + 8} V${y! - 3} Q${x} ${y! - 12} ${x! + 6} ${y! - 3} V${y! + 8} Z`}
            fill={GLOW}
          />
        </G>
      ))}
    </G>
  ),
  'prophet-4': () => (
    <G>
      {dove(78, 113)}
      {dove(98, 113, true)}
      {dove(176, 99)}
      {dove(222, 129, true)}
      {dove(38, 137)}
    </G>
  ),
  'prophet-2': () => (
    <G>
      {palm(24, 197, 0.8, WOOD, '#2C7F4D')}
      {palm(70, 199, 0.7, WOOD, '#3B9560')}
    </G>
  ),
  'prophet-3': () => well(188, 194, '#0B7A63'),

  'quran-2': () => (
    <G>
      <Path
        d="M188 182 L202 92 M206 182 L220 92"
        stroke="#E0A010"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M190 168 H208 M192.5 152 H210.5 M195 136 H213 M197.5 120 H215.5 M200 104 H218"
        stroke="#E0A010"
        strokeWidth={4}
      />
    </G>
  ),
  'quran-3': () => (
    <G>
      <Path d="M238 -40 V58" stroke="#9A6A00" strokeWidth={2.5} />
      <Circle cx={238} cy={76} r={25} fill={GLOW} opacity={0.3} />
      <Path d="M229 64 Q238 50 247 64 Z" fill="#E0A010" />
      <Path d="M227 64 H249 L245 86 H231 Z" fill="#FFF3C9" stroke="#E0A010" strokeWidth={2.5} />
      <Path d="M238 69 Q243 76 238 81 Q233 76 238 69 Z" fill="#F2683C" />
      <Path d="M230 86 H246 L238 94 Z" fill="#E0A010" />
    </G>
  ),
  'quran-4': () => (
    <G transform="translate(0 -6)">
      <Path d="M140 186 H232 L246 200 H128 Z" fill="#C8442E" />
      <Path d="M147 189 H225 L233 197 H139 Z" fill="none" stroke="#FFC233" strokeWidth={2} />
      <Path d="M148 190 Q146 177 160 178 Q174 177 172 190 Q160 194 148 190 Z" fill="#0B7A63" />
      <Path d="M206 190 Q204 177 218 178 Q232 177 230 190 Q218 194 206 190 Z" fill="#E0A010" />
    </G>
  ),
  'quran-1': () => (
    <G transform="translate(0 -5)">
      <Path
        d="M104 196 L134 172 M134 196 L104 172"
        stroke="#B4662A"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Path d="M119 176 Q106 162 92 167 L98 181 Q110 176 119 184 Z" fill="#FFF6E6" />
      <Path d="M119 176 Q132 162 146 167 L140 181 Q128 176 119 184 Z" fill="#FFFFFF" />
      <Path
        d="M99 171 Q106 169 112 173 M101 176 Q107 174 113 178 M139 171 Q132 169 126 173 M137 176 Q131 174 125 178"
        stroke="#9AA7A3"
        strokeWidth={1.4}
        fill="none"
      />
    </G>
  ),

  'everyday-4': () => (
    <G>
      <Rect x={115} y={92} width={16} height={90} fill="#FFF6E6" />
      <Rect x={111} y={88} width={24} height={6} rx={2} fill={STONE_DARK} />
      <Path d="M116 88 V74 H130 V88 Z" fill="#FFF6E6" />
      <Path d="M120 88 V80 Q123 76 126 80 V88 Z" fill="#7E3347" />
      <Path d="M114 74 Q123 58 132 74 Z" fill="#0B7A63" />
      <Circle cx={123} cy={61} r={2.4} fill="#E0A010" />
      <Path d="M120 118 V110 Q123 106 126 110 V118 Z" fill="#7E3347" opacity={0.7} />
    </G>
  ),
  'everyday-3': () => (
    <G>
      <Path
        d="M-6 66 Q60 92 122 74 Q188 92 246 72 Q310 90 366 66"
        stroke="#7E3347"
        strokeWidth={2}
        fill="none"
      />
      {[
        [18, 73],
        [46, 79],
        [74, 80],
        [102, 77],
        [146, 78],
        [174, 81],
        [202, 80],
        [230, 75],
        [268, 76],
        [296, 80],
        [324, 77],
        [350, 71],
      ].map(([x, y], i) => (
        <Path
          key={x}
          d={`M${x! - 7} ${y} H${x! + 7} L${x} ${y! + 14} Z`}
          fill={['#FFC233', '#FFFFFF', '#0B7A63', '#1670B0'][i % 4]}
        />
      ))}
    </G>
  ),
  'everyday-2': () => (
    <G>
      <Path d="M123 188 V142" stroke="#9A6A00" strokeWidth={4} />
      <Path d="M112 190 H134" stroke="#9A6A00" strokeWidth={5} strokeLinecap="round" />
      <Path d="M100 145 H146" stroke="#E0A010" strokeWidth={4} strokeLinecap="round" />
      <Path
        d="M102 146 L94 164 M102 146 L110 164 M144 146 L136 164 M144 146 L152 164"
        stroke="#9A6A00"
        strokeWidth={1.5}
      />
      <Path d="M91 164 H113 Q102 175 91 164 Z M133 164 H155 Q144 175 133 164 Z" fill="#E0A010" />
      <Circle cx={123} cy={141} r={4} fill="#E0A010" />
    </G>
  ),
  'everyday-1': () => (
    <G>
      {[38, 76].map((x) => (
        <G key={x}>
          <Ellipse cx={x - 6} cy={180} rx={9} ry={6} fill="#E7A35A" />
          <Ellipse cx={x + 7} cy={179} rx={9} ry={6} fill="#F0BE7A" />
          <Ellipse cx={x} cy={175} rx={9} ry={5.5} fill="#D98E3F" />
          <Path d={`M${x - 17} 181 H${x + 17} L${x + 12} 196 H${x - 12} Z`} fill="#9A5B2B" />
          <Path
            d={`M${x - 15} 186 H${x + 15} M${x - 13.5} 191 H${x + 13.5}`}
            stroke="#C98A4E"
            strokeWidth={2}
          />
        </G>
      ))}
    </G>
  ),
  'everyday-5': () => (
    <G>
      <Path d="M166 190 V202 M246 190 V202" stroke="#5A3213" strokeWidth={5} />
      <Rect x={156} y={184} width={100} height={8} rx={3} fill="#FFF6E6" />
      <Path
        d="M196 184 Q194 170 206 170 Q218 170 216 184 Z M216 176 L224 171 M206 170 V166"
        fill="#1670B0"
        stroke="#1670B0"
        strokeWidth={3}
        strokeLinecap="round"
      />
      {[166, 182, 232, 246].map((x) => (
        <G key={x}>
          <Path d={`M${x - 5} 177 H${x + 5} L${x + 3.5} 184 H${x - 3.5} Z`} fill="#C8442E" />
          <Path
            d={`M${x} 173 q-2 -3 0 -5`}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      ))}
    </G>
  ),
};
