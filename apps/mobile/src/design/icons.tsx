import { View, type ColorValue } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from './tokens';

type IconProps = { size?: number; color?: string };

/** An eight-point star, the mark for sparks. */
export function Spark({ size = 24, color = colors.gold }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill={color} stroke={color === colors.gold ? colors.goldEdge : color} strokeWidth={1.4}>
        <Path
          strokeLinejoin="round"
          d="M12 1.5 L14.8 5.3 L19.4 4.6 L18.7 9.2 L22.5 12 L18.7 14.8 L19.4 19.4 L14.8 18.7 L12 22.5 L9.2 18.7 L4.6 19.4 L5.3 14.8 L1.5 12 L5.3 9.2 L4.6 4.6 L9.2 5.3 Z"
        />
      </G>
      <Circle cx={12} cy={12} r={3.4} fill="#FFFFFF" opacity={color === colors.gold ? 0.75 : 0} />
    </Svg>
  );
}

export function Sunrise({ size = 24, color = '#F2683C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 16 A7 7 0 0 1 19 16 Z" fill={color} />
      <Path
        d="M12 3 V6 M4.2 6.2 L6.3 8.3 M19.8 6.2 L17.7 8.3 M2 19.5 H22"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MapFold({ size = 24, color = colors.forestDark }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 6 L9 3.5 L15 6 L21 3.5 V18 L15 20.5 L9 18 L3 20.5 Z M9 3.5 V18 M15 6 V20.5"
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function OpenBook({ size = 32, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path
        d="M15 8 Q9 4.5 3 6.5 V24 Q9 22 15 25.5 Z M17 8 Q23 4.5 29 6.5 V24 Q23 22 17 25.5 Z"
        fill={color}
      />
    </Svg>
  );
}

export function Flame({ size = 32, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path d="M16 2 C18 9 27 12 27 20 A11 10 0 0 1 5 20 C5 12 14 9 16 2 Z" fill={color} />
      <Path
        d="M16 14 C17 18 21 19 21 23 A5 5 0 0 1 11 23 C11 19 15 18 16 14 Z"
        fill={colors.gold}
      />
    </Svg>
  );
}

export function Close({ size = 22, color = colors.muted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22">
      <Path d="M4 4 L18 18 M18 4 L4 18" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
    </Svg>
  );
}

export function Tick({ size = 22, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path
        d="M4 12 L9 17 L18 6"
        stroke={color}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function Chest({
  size = 72,
  open = false,
  dim = false,
}: {
  size?: number;
  open?: boolean;
  dim?: boolean;
}) {
  const wood = dim ? '#B9CFCA' : '#B4662A';
  const dark = dim ? '#93B0A9' : '#7C3F14';
  const metal = dim ? '#DCE9E6' : colors.gold;
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72">
      {open ? (
        <G>
          <Path
            d="M12 30 L18 8 H54 L60 30 Z"
            fill={dark}
            stroke={dark}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path
            d="M36 2 L39 12 L49 9 L43 17 L52 23 L41 24 L40 34 H32 L31 24 L20 23 L29 17 L23 9 L33 12 Z"
            fill={colors.gold}
          />
        </G>
      ) : (
        <Path
          d="M9 34 V28 Q9 13 24 13 H48 Q63 13 63 28 V34 Z"
          fill={wood}
          stroke={dark}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}
      <Rect x={9} y={33} width={54} height={29} rx={5} fill={wood} stroke={dark} strokeWidth={3} />
      <Path d="M20 34 V61 M52 34 V61" stroke={metal} strokeWidth={5} />
      <Rect
        x={29}
        y={31}
        width={14}
        height={15}
        rx={4}
        fill={metal}
        stroke={dark}
        strokeWidth={2.4}
      />
      <Circle cx={36} cy={38} r={2.4} fill={dark} />
    </Svg>
  );
}

/** Tab icons: outlined when idle, in full colour when selected. */
export function TabGlyph({
  kind,
  color,
  focused,
}: {
  kind: 'journey' | 'practice' | 'quests' | 'ask' | 'profile';
  color: ColorValue;
  focused: boolean;
}) {
  const line = {
    stroke: color,
    strokeWidth: 2.4,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  const fill = (c: string) => (focused ? c : 'none');
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 52,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? colors.forestSoft : 'transparent',
      }}
    >
      <Svg width={28} height={28} viewBox="0 0 28 28">
        {kind === 'journey' ? (
          <G>
            <Circle cx={14} cy={3.6} r={2} fill="none" {...line} />
            <Path
              d="M7.5 10 Q8 5.6 14 5.6 Q20 5.6 20.5 10 Z"
              fill={fill(colors.forest)}
              {...line}
            />
            <Path d="M8 10 H20 Q23 16 20 23 H8 Q5 16 8 10 Z" fill={fill(colors.gold)} {...line} />
            <Path
              d="M14 14 C15 16 17 16.6 17 18.6 A3 2.6 0 0 1 11 18.6 C11 16.6 13 16 14 14 Z"
              fill={color}
            />
          </G>
        ) : kind === 'practice' ? (
          <Path
            d="M14 3 C15.5 9 22 11.5 22 17.5 A8 7.5 0 0 1 6 17.5 C6 11.5 12.5 9 14 3 Z M10 17.5 A4 4 0 0 0 13 21"
            fill={fill('#8CC8EE')}
            {...line}
          />
        ) : kind === 'quests' ? (
          <Path d="M7 25 V4 M7 5 H22 L18 10 L22 15 H7" fill={fill('#FF9F55')} {...line} />
        ) : kind === 'ask' ? (
          <Path
            d="M5 5 H23 V18 H14 L8.5 23 V18 H5 Z M10 11.5 H18"
            fill={fill('#CDBFF5')}
            {...line}
          />
        ) : (
          <Path
            d="M14 13 A4.6 4.6 0 1 0 14 3.8 A4.6 4.6 0 0 0 14 13 Z M5 24 Q5.5 16.5 14 16.5 Q22.5 16.5 23 24 Z"
            fill={fill('#F7BFB3')}
            {...line}
          />
        )}
      </Svg>
    </View>
  );
}
