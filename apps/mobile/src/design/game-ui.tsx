import { useEffect, useRef } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useGuest } from '../state/guest-context';
import { Spark } from './icons';
import { Title } from './text';
import { colors, fonts } from './tokens';

/** What a character says. Interface talk only, never teaching. */
export function Bubble({ children, tail = 'left' }: PropsWithChildren<{ tail?: 'left' | 'down' }>) {
  return (
    <View style={styles.bubble}>
      <View style={[styles.tail, tail === 'left' ? styles.tailLeft : styles.tailDown]} />
      {children}
    </View>
  );
}

export function Stat({
  icon,
  value,
  label,
  onPress,
}: {
  icon: ReactNode;
  value: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.stat}
    >
      {icon}
      <Text style={styles.statText} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
    </Pressable>
  );
}

/** A filling bar. Pass a label unless nearby text already says the same thing. */
export function Meter({
  value,
  total,
  color = colors.forest,
  height = 16,
  label,
  track = colors.border,
}: {
  value: number;
  total: number;
  color?: string;
  height?: number;
  label?: string;
  track?: string;
}) {
  const { effectiveReduceMotion } = useGuest();
  const part = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
  const fill = useRef(new Animated.Value(part)).current;
  useEffect(() => {
    if (effectiveReduceMotion) fill.setValue(part);
    else {
      Animated.timing(fill, {
        toValue: part,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();
    }
  }, [part, effectiveReduceMotion, fill]);
  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? 'progressbar' : undefined}
      accessibilityLabel={label}
      accessibilityValue={
        label ? { min: 0, max: total, now: value, text: `${value} of ${total}` } : undefined
      }
      style={{
        height,
        borderRadius: height,
        backgroundColor: track,
        overflow: 'hidden',
        flexGrow: 1,
      }}
    >
      <Animated.View
        style={{
          height: '100%',
          borderRadius: height,
          backgroundColor: color,
          width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      >
        <View style={[styles.shine, { top: height * 0.22, height: height * 0.22 }]} />
      </Animated.View>
    </View>
  );
}

const SCATTER = [
  [-150, -60, 22],
  [-118, -140, 30],
  [-66, -176, 18],
  [-14, -196, 26],
  [48, -182, 20],
  [104, -150, 32],
  [148, -72, 22],
  [-164, 24, 16],
  [160, 18, 18],
  [-92, -84, 14],
  [84, -92, 15],
  [10, -130, 14],
] as const;

/** One burst of eight-point stars. With reduced motion they are simply there. */
export function StarBurst({ scale = 1 }: { scale?: number }) {
  const { effectiveReduceMotion } = useGuest();
  const t = useRef(new Animated.Value(effectiveReduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (effectiveReduceMotion) t.setValue(1);
    else
      Animated.spring(t, { toValue: 1, friction: 6, tension: 34, useNativeDriver: true }).start();
  }, [effectiveReduceMotion, t]);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.burst}
    >
      {SCATTER.map(([x, y, size], i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            opacity: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, x * scale] }) },
              { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [40, y * scale] }) },
              {
                rotate: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', `${(i % 2 ? -1 : 1) * 70}deg`],
                }),
              },
              { scale: t },
            ],
          }}
        >
          <Spark size={size} color={[colors.gold, '#F2683C', colors.teal, colors.plum][i % 4]} />
        </Animated.View>
      ))}
    </View>
  );
}

export function SparkReward({ amount, label }: { amount: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${amount} sparks, ${label}`} style={styles.reward}>
      <Spark size={30} />
      <Title size={22} color={colors.goldInk}>{`+${amount}`}</Title>
      <Text style={styles.rewardLabel} maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tail: {
    position: 'absolute',
    width: 16,
    height: 16,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  tailLeft: { left: -9, top: 24, borderLeftWidth: 2, borderBottomWidth: 2 },
  tailDown: { bottom: -9, left: 36, borderRightWidth: 2, borderBottomWidth: 2 },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 6,
  },
  statText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  shine: {
    position: 'absolute',
    left: 8,
    right: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  burst: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.goldSoft,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rewardLabel: { flex: 1, color: colors.warning, fontSize: 15 },
});
