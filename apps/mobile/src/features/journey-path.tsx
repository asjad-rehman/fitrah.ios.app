import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Lesson, LessonProgressRecord } from '../content/contracts';
import type { Chapter, Unit } from '../content/world';
import { Character } from '../design/characters';
import { Chest, Flame, OpenBook } from '../design/icons';
import { Title } from '../design/text';
import { colors, fonts } from '../design/tokens';
import { useGame } from '../state/game-context';
import { useGuest } from '../state/guest-context';

const ROW = 116;
const SWAY = [0, 0.62, 1, 0.62, 0, -0.62, -1, -0.62];

export interface PathLesson {
  lesson: Lesson;
  record?: LessonProgressRecord;
  isNext: boolean;
}

type Stop =
  { type: 'lesson'; entry: PathLesson } | { type: 'planned'; title: string } | { type: 'chest' };

/** One unit: a sign, then a winding run of stops. `start` keeps the bends going between units. */
export function UnitPath({
  unit,
  number,
  chapter,
  lessons,
  plannedTitles,
  start,
  width,
  chest,
  onLesson,
  onChest,
}: {
  unit: Unit;
  number: number;
  chapter: Chapter;
  lessons: PathLesson[];
  plannedTitles: string[];
  start: number;
  width: number;
  chest: 'none' | 'waiting' | 'ready' | 'open';
  onLesson: (lesson: Lesson) => void;
  onChest: () => void;
}) {
  const c = chapter.colors;
  const { hostFor } = useGame();
  const stops: Stop[] = [
    ...lessons.map((entry): Stop => ({ type: 'lesson', entry })),
    ...plannedTitles.map((title): Stop => ({ type: 'planned', title })),
    ...(chest === 'none' ? [] : [{ type: 'chest' } as Stop]),
  ];
  const reach = Math.min(width * 0.2, 92);
  const xs = stops.map((_, i) => width / 2 + SWAY[(start + i) % SWAY.length]! * reach);
  const line = xs
    .map((x, i) => {
      const y = i * ROW + ROW / 2;
      if (i === 0) return `M${x} ${y - ROW * 0.35} L${x} ${y}`;
      const py = y - ROW;
      return `C${xs[i - 1]} ${py + ROW * 0.55} ${x} ${y - ROW * 0.55} ${x} ${y}`;
    })
    .join(' ');
  const written = lessons.length > 0;

  return (
    <View>
      <View
        style={[
          styles.sign,
          written ? { backgroundColor: c.fill, borderColor: c.edge } : styles.signPlanned,
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text
            style={[styles.signKicker, { color: written ? '#FFFFFF' : colors.muted }]}
            maxFontSizeMultiplier={1.3}
          >
            {written ? `Unit ${number}` : `Unit ${number}, planned`}
          </Text>
          <Title size={21} header color={written ? '#FFFFFF' : colors.ink}>
            {unit.title}
          </Title>
          {written && unit.mastery ? (
            <Text style={styles.signBody} maxFontSizeMultiplier={1.4}>
              {unit.mastery}
            </Text>
          ) : null}
        </View>
        {written ? <Character name={hostFor(chapter.host)} size={74} mood="happy" /> : null}
      </View>

      <View style={{ height: stops.length * ROW }}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={width} height={stops.length * ROW}>
            <Path
              d={line}
              stroke={colors.surface}
              strokeWidth={26}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d={line}
              stroke={c.fill}
              opacity={0.35}
              strokeWidth={5}
              strokeDasharray="2 14"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </View>
        {stops.map((stop, i) => {
          const x = xs[i]!;
          const side = x > width / 2 + 4 ? 'left' : 'right';
          const size =
            stop.type === 'planned' ? 46 : stop.type === 'lesson' && stop.entry.isNext ? 84 : 74;
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                top: i * ROW,
                height: ROW,
                left: 0,
                right: 0,
                justifyContent: 'center',
              }}
            >
              <View style={{ position: 'absolute', left: x - size / 2 }}>
                {stop.type === 'lesson' ? (
                  <LessonStop
                    entry={stop.entry}
                    size={size}
                    fill={c.fill}
                    edge={c.edge}
                    onPress={() => onLesson(stop.entry.lesson)}
                  />
                ) : stop.type === 'planned' ? (
                  <View style={[styles.planned, { borderColor: c.fill }]} />
                ) : (
                  <ChestStop state={chest} unit={unit} size={size} onPress={onChest} />
                )}
              </View>
              <View
                pointerEvents="none"
                importantForAccessibility={stop.type === 'lesson' ? 'no-hide-descendants' : 'auto'}
                accessibilityElementsHidden={stop.type === 'lesson'}
                style={[
                  styles.label,
                  side === 'right'
                    ? { left: x + size / 2 + 12, right: 12 }
                    : { right: width - x + size / 2 + 12, left: 12, alignItems: 'flex-end' },
                ]}
              >
                <Title
                  size={16}
                  color={stop.type === 'planned' ? colors.muted : colors.ink}
                  style={{ textAlign: side === 'right' ? 'left' : 'right' }}
                >
                  {stop.type === 'lesson'
                    ? stop.entry.lesson.title
                    : stop.type === 'planned'
                      ? stop.title
                      : 'Unit chest'}
                </Title>
                <Text
                  style={[styles.sub, { textAlign: side === 'right' ? 'left' : 'right' }]}
                  maxFontSizeMultiplier={1.3}
                >
                  {stop.type === 'planned'
                    ? 'Planned'
                    : stop.type === 'chest'
                      ? chest === 'open'
                        ? 'Opened'
                        : `${unit.chest!.sparks} sparks and something new for ${chapter.place.toLowerCase()}`
                      : stop.entry.lesson.status !== 'published'
                        ? `Draft, ${progressLabel(stop.entry.record).toLowerCase()}`
                        : progressLabel(stop.entry.record)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const progressLabel = (record?: LessonProgressRecord) =>
  record?.status === 'completed'
    ? 'Completed'
    : record?.status === 'in_progress'
      ? `Resume · Step ${record.currentStepIndex + 1}`
      : 'Start';

function usePulse(active: boolean) {
  const { effectiveReduceMotion } = useGuest();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pulse.setValue(0);
    if (!active || effectiveReduceMotion) return;
    const step = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: 850,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]), { iterations: 8 });
    loop.start();
    return () => loop.stop();
  }, [active, effectiveReduceMotion, pulse]);
  return pulse;
}

function LessonStop({
  entry,
  size,
  fill,
  edge,
  onPress,
}: {
  entry: PathLesson;
  size: number;
  fill: string;
  edge: string;
  onPress: () => void;
}) {
  const { lesson, record, isNext } = entry;
  const done = record?.status === 'completed';
  const draft = lesson.status !== 'published';
  const pulse = usePulse(isNext);
  return (
    <View style={{ width: size, height: size }}>
      {isNext ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              borderColor: fill,
              borderRadius: size,
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0.2] }),
              transform: [
                { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) },
              ],
            },
          ]}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open lesson ${lesson.title}. ${draft ? 'Draft. ' : ''}${progressLabel(record)}`}
        onPress={onPress}
        style={({ pressed }) => [
          styles.stop,
          {
            width: size,
            height: size,
            borderRadius: size,
            backgroundColor: done ? colors.gold : fill,
            borderColor: done ? colors.goldEdge : edge,
            borderBottomWidth: pressed ? 2 : 7,
            transform: [{ translateY: pressed ? 4 : 0 }],
          },
        ]}
      >
        {done ? <Flame size={size * 0.5} /> : <OpenBook size={size * 0.46} />}
      </Pressable>
    </View>
  );
}

function ChestStop({
  state,
  unit,
  size,
  onPress,
}: {
  state: 'none' | 'waiting' | 'ready' | 'open';
  unit: Unit;
  size: number;
  onPress: () => void;
}) {
  const pulse = usePulse(state === 'ready');
  const ready = state === 'ready';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        ready
          ? `Open the chest for ${unit.title}`
          : state === 'open'
            ? `Chest for ${unit.title}, opened`
            : `Chest for ${unit.title}. Finish the unit to open it`
      }
      accessibilityState={{ disabled: !ready }}
      disabled={!ready}
      onPress={onPress}
    >
      <Animated.View
        style={{
          transform: [
            { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '4deg'] }) },
            { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          ],
        }}
      >
        <Chest size={size} open={state === 'open'} dim={state === 'waiting'} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 18,
    marginBottom: 6,
    paddingLeft: 18,
    paddingRight: 12,
    paddingVertical: 14,
    borderRadius: 24,
    borderBottomWidth: 6,
  },
  signPlanned: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
  },
  signKicker: { fontFamily: fonts.displaySemi, fontSize: 15 },
  signBody: { color: '#FFFFFF', fontSize: 15, lineHeight: 21 },
  stop: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: -9, left: -9, right: -9, bottom: -9, borderWidth: 6 },
  planned: {
    width: 46,
    height: 46,
    borderRadius: 46,
    borderWidth: 3,
    borderStyle: 'dashed',
    backgroundColor: colors.canvas,
    opacity: 0.8,
  },
  label: { position: 'absolute' },
  sub: { color: colors.muted, fontSize: 14, lineHeight: 19 },
});
