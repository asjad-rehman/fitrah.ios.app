import { View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  G,
  Circle,
  Ellipse,
} from 'react-native-svg';

// The reader looks through a carved arch towards the last light in the courtyard.
export function ReadingRoom() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: 142, borderRadius: 22, overflow: 'hidden', backgroundColor: '#103B40' }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 360 142" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="twilight" x2="0%" y2="100%">
            <Stop stopColor="#253D67" />
            <Stop offset="1" stopColor="#E7B98B" />
          </LinearGradient>
          <RadialGradient id="glow">
            <Stop stopColor="#FFE4A0" stopOpacity={0.85} />
            <Stop offset="1" stopColor="#FFD174" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="360" height="142" fill="#123E41" />
        <Path
          d="M99 124V63C99 40 128 34 180 3C232 34 261 40 261 63V124Z"
          fill="url(#twilight)"
          stroke="#BEA575"
          strokeWidth="4"
        />
        <Circle cx="211" cy="45" r="11" fill="#FFEAC1" />
        <Path d="M101 89Q129 73 153 89T202 84T259 85V121H101Z" fill="#718A89" />
        <Path d="M100 103Q135 86 169 98T229 96T259 95V123H100Z" fill="#486E69" />
        <Path d="M0 116Q180 103 360 116V142H0Z" fill="#754F3C" />
        <Path d="M0 121Q180 108 360 121" fill="none" stroke="#BC8E62" strokeWidth="2" />
        {[24, 57, 281, 314].map((x, i) => (
          <G key={x}>
            <Rect
              x={x}
              y={55 + (i % 2) * 6}
              width={10}
              height={32 - (i % 2) * 6}
              rx={2}
              fill={i % 2 ? '#B2BFA1' : '#C88C65'}
            />
            <Path d={`M${x + 2} 64h6m-6 14h6`} stroke="#FFE5B5" strokeWidth={2} />
          </G>
        ))}
        <Path d="M0 90h87m186 0h87" stroke="#A47858" strokeWidth="5" />
        <Ellipse cx="178" cy="130" rx="56" ry="5" fill="#533D33" />
        <Path
          d="M124 119Q147 111 179 121Q202 109 233 116L239 126Q209 120 180 132Q145 122 122 126Z"
          fill="#175B50"
          stroke="#102F2E"
          strokeWidth="2"
        />
        <Path
          d="M125 116Q148 105 179 117Q200 105 231 113L235 122Q208 116 179 127Q152 116 123 121Z"
          fill="#FFF2D3"
        />
        <Path
          d="M179 117v9m-43-11q15-4 32 3m25 0q13-6 28-5"
          fill="none"
          stroke="#BA976A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Path d="M74 0v23" stroke="#D9BA72" strokeWidth="2" />
        <Circle cx="74" cy="41" r="25" fill="url(#glow)" />
        <Path d="M66 33l8-9 8 9-2 16-6 4-6-4z" fill="#FFD880" stroke="#7C5835" strokeWidth="2" />
        <Path d="M74 27v23m-9-16h18" stroke="#AC7A42" strokeWidth="2" />
      </Svg>
    </View>
  );
}
