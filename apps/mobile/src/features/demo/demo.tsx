import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { useGuest } from '../../state/guest-context';
import { HARDSHIP_SCENES } from './hardship-scenes';
import { SOCK_SCENES } from './sock-scenes';
import type { Wear } from './look';
import { PRAYER_SCENES } from './prayer-scenes';
import { STAGE, type Scene, type School } from './scene';
import { WUDU_SCENES } from './wudu-scenes';

export const SCENES: Record<string, Scene> = {
  ...WUDU_SCENES,
  ...PRAYER_SCENES,
  ...HARDSHIP_SCENES,
  ...SOCK_SCENES,
};

const FRAME_MS = 33;

const Backdrop = memo(function Backdrop({ scene, width }: { scene: string; width: number }) {
  return (
    <Svg width={width} height={width * 0.75} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}>
      {SCENES[scene]!.back}
    </Svg>
  );
});

/** A still moment from a scene, for the strip of steps. */
export const DemoStill = memo(function DemoStill({
  scene,
  school,
  wear,
  width,
}: {
  scene: string;
  school: School;
  wear: Wear;
  width: number;
}) {
  const s = SCENES[scene]!;
  return (
    <Svg width={width} height={width * 0.75} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}>
      {s.back}
      {s.draw({ t: s.still, loop: 0, school, wear })}
    </Svg>
  );
});

/**
 * One demonstration. It plays a set number of times, then rests on the moment that
 * explains it. With reduced motion it starts at rest and plays only when asked.
 */
export function Demo({
  scene,
  school,
  wear,
  width,
  label,
  onDone,
}: {
  scene: string;
  school: School;
  wear: Wear;
  width: number;
  /** Describes the movement for people who do not see it. */
  label: string;
  onDone?: () => void;
}) {
  const { effectiveReduceMotion } = useGuest();
  const s = SCENES[scene]!;
  const [playing, setPlaying] = useState(!effectiveReduceMotion);
  const [elapsed, setElapsed] = useState(0);
  const held = useRef(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    held.current = 0;
    setElapsed(0);
    setPlaying(!effectiveReduceMotion);
  }, [scene, school, wear, effectiveReduceMotion]);

  const total = s.seconds * s.loops;
  useEffect(() => {
    if (!playing) return;
    const from = held.current;
    let start: number | null = null;
    let drawn = 0;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const at = from + (now - start) / 1000;
      if (at >= total) {
        held.current = 0;
        setElapsed(0);
        setPlaying(false);
        done.current?.();
        return;
      }
      if (now - drawn >= FRAME_MS) {
        drawn = now;
        held.current = at;
        setElapsed(at);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, total, scene, school, wear]);

  const loop = Math.min(s.loops - 1, Math.floor(elapsed / s.seconds));
  const resting = !playing && elapsed === 0;
  const t = resting ? s.still : (elapsed % s.seconds) / s.seconds;

  return (
    <View style={[styles.card, { width, height: width * 0.75 }]}>
      <View accessible accessibilityRole="image" accessibilityLabel={label}>
        <Backdrop scene={scene} width={width} />
        {/* A new drawing for each scene. Reused shapes keep the last scene's transform on
            the phone when the next one does not set its own, and land in the wrong place. */}
        <Svg
          key={scene}
          width={width}
          height={width * 0.75}
          viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
          style={StyleSheet.absoluteFill}
        >
          {s.draw({ t, loop, school, wear })}
        </Svg>
      </View>
      {s.counted ? (
        <View
          style={styles.count}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Title
            size={18}
            color={colors.ink}
          >{`${resting ? 1 : (loop % s.counted) + 1} of ${s.counted}`}</Title>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        onPress={() => setPlaying((on) => !on)}
        style={({ pressed }) => [styles.play, { opacity: pressed ? 0.7 : 1 }]}
      >
        <Svg width={22} height={22} viewBox="0 0 22 22">
          {playing ? (
            <>
              <Rect x={4} y={3} width={5} height={16} rx={2} fill={colors.ink} />
              <Rect x={13} y={3} width={5} height={16} rx={2} fill={colors.ink} />
            </>
          ) : (
            <Path
              d="M6 4 L18 11 L6 18 Z"
              fill={colors.ink}
              stroke={colors.ink}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden' },
  count: {
    position: 'absolute',
    left: 12,
    top: 10,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  play: {
    position: 'absolute',
    right: 10,
    top: 8,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: colors.border,
  },
});
