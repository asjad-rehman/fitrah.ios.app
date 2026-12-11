import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { useGuest } from '../state/guest-context';
import { colors } from './tokens';

export type LanternMood = 'idle' | 'cheer' | 'think' | 'rest';

const FLAME_SIZE: Record<LanternMood, number> = { idle: 1, cheer: 1.22, think: 0.94, rest: 0.7 };

/**
 * Sabilo's guide. It is a lantern with no face, and it shows mood through its
 * flame and swing only. The flame never goes out. Keep it away from Arabic and
 * source passages. See "Mobile: Lantern Path" in docs/DESIGN.md.
 */
export function Lantern({ size = 96, mood = 'idle' }: { size?: number; mood?: LanternMood }) {
  const { effectiveReduceMotion } = useGuest();
  const hop = useRef(new Animated.Value(0)).current;
  const swing = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const height = size * 1.35;

  useEffect(() => {
    hop.setValue(0);
    swing.setValue(mood === 'think' ? 1 : 0);
    breath.setValue(0);
    if (effectiveReduceMotion) return;

    const move = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const animation =
      mood === 'idle'
        ? Animated.loop(Animated.sequence([move(breath, 1, 1600), move(breath, 0, 1600)]))
        : mood === 'cheer'
          ? Animated.sequence([
              move(hop, 1, 160),
              Animated.spring(hop, { toValue: 0, friction: 4, useNativeDriver: true }),
            ])
          : mood === 'think'
            ? Animated.sequence([move(swing, -1, 180), move(swing, 1, 220)])
            : null;
    animation?.start();
    return () => animation?.stop();
  }, [mood, effectiveReduceMotion, hop, swing, breath]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height }}
    >
      <Animated.View
        style={{
          width: size,
          height,
          transformOrigin: 'top',
          transform: [
            { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.16] }) },
            { rotate: swing.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] }) },
          ],
        }}
      >
        <Svg width={size} height={height} viewBox="0 0 100 135">
          <Circle cx={50} cy={14} r={10} fill="none" stroke={colors.forestDark} strokeWidth={5} />
          <Path d="M26 42 Q50 12 74 42 Z" fill={colors.forest} />
          <Rect x={20} y={39} width={60} height={10} rx={5} fill={colors.forestDark} />
          <Path
            d="M25 49 H75 Q90 78 76 112 H24 Q10 78 25 49 Z"
            fill={colors.goldSoft}
            stroke={colors.forest}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <Ellipse cx={50} cy={84} rx={24} ry={25} fill={colors.gold} opacity={0.32} />
          <Rect x={18} y={110} width={64} height={12} rx={6} fill={colors.forestDark} />
          <Rect x={29} y={120} width={42} height={9} rx={4.5} fill={colors.forest} />
        </Svg>
        <Animated.View
          style={{
            position: 'absolute',
            left: size * 0.3,
            top: height * 0.43,
            transformOrigin: 'bottom',
            transform: [
              { scale: FLAME_SIZE[mood] },
              { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) },
            ],
          }}
        >
          <Svg width={size * 0.4} height={height * 0.38} viewBox="0 0 40 51">
            <Path
              d="M20 1 C24 14 37 20 37 34 A17 16 0 0 1 3 34 C3 24 14 18 20 1 Z"
              fill={colors.gold}
              stroke={colors.goldEdge}
              strokeWidth={2}
            />
            <Path
              d="M20 22 C22 29 29 32 29 39 A9 9 0 0 1 11 39 C11 33 18 30 20 22 Z"
              fill="#FFFFFF"
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
