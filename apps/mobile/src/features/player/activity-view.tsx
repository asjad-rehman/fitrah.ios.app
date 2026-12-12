import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { shuffled, type Activity } from '../../content/activities';
import { haptic } from '../../design/feedback';
import { Tick } from '../../design/icons';
import { Title } from '../../design/text';
import { colors, fonts } from '../../design/tokens';
import { useGuest } from '../../state/guest-context';

/** `auto` results need no "Check answer": the exercise only ends when it is right. */
export interface Result {
  right: boolean;
  why: string;
  auto?: boolean;
}
type Of<K extends Activity['kind']> = Extract<Activity, { kind: K }>;
interface Props<A> {
  activity: A;
  locked: boolean;
  onResult: (result: Result | null) => void;
}

export function ActivityView({ activity, ...rest }: Props<Activity>) {
  switch (activity.kind) {
    case 'choose':
      return <Choose activity={activity} {...rest} />;
    case 'spot':
      return <Spot activity={activity} {...rest} />;
    case 'gap':
      return <Gap activity={activity} {...rest} />;
    case 'order':
      return <Order activity={activity} {...rest} />;
    case 'match':
      return <Match activity={activity} {...rest} />;
    case 'sort':
      return <Sort activity={activity} {...rest} />;
  }
}

type TileState = 'idle' | 'picked' | 'right' | 'wrong' | 'gone';

/** A pressable answer. State is shown by outline, fill and mark, never by colour alone. */
function Tile({
  label,
  hint,
  state,
  mark,
  disabled,
  role = 'button',
  onPress,
  center = false,
  grow = false,
}: {
  label: string;
  hint?: string;
  state: TileState;
  mark?: ReactNode;
  disabled?: boolean;
  role?: 'button' | 'radio';
  onPress: () => void;
  center?: boolean;
  grow?: boolean;
}) {
  const { textMultiplier } = useGuest();
  const on = state !== 'idle' && state !== 'gone';
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      accessibilityState={{ selected: on, disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        grow && { flex: 1 },
        state === 'picked' && styles.picked,
        state === 'right' && styles.right,
        state === 'wrong' && styles.wrong,
        state === 'gone' && { opacity: 0.35 },
        pressed && { borderBottomWidth: 2, marginTop: 3 },
      ]}
    >
      {mark}
      <View style={{ flexShrink: 1, flexGrow: center ? 0 : 1 }}>
        <Text
          maxFontSizeMultiplier={1.5}
          style={[
            styles.tileText,
            {
              fontSize: Math.round(17 * textMultiplier),
              lineHeight: Math.round(24 * textMultiplier),
              textAlign: center ? 'center' : 'left',
            },
          ]}
        >
          {label}
        </Text>
        {hint ? (
          <Text style={styles.tileHint} maxFontSizeMultiplier={1.5}>
            {hint}
          </Text>
        ) : null}
      </View>
      {state === 'right' ? <Tick size={20} color={colors.forestDark} /> : null}
    </Pressable>
  );
}

function Choose({ activity, locked, onResult }: Props<Of<'choose'>>) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <View style={styles.stack} accessibilityRole="radiogroup">
      {shuffled(activity.options, activity.id).map((o) => (
        <Tile
          key={o.id}
          role="radio"
          label={o.label}
          hint={o.hint}
          disabled={locked}
          state={
            picked !== o.id
              ? 'idle'
              : !locked
                ? 'picked'
                : o.id === activity.answer
                  ? 'right'
                  : 'wrong'
          }
          onPress={() => {
            setPicked(o.id);
            onResult({ right: o.id === activity.answer, why: o.feedback });
          }}
        />
      ))}
    </View>
  );
}

function Spot({ activity, locked, onResult }: Props<Of<'spot'>>) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <View style={styles.stack} accessibilityRole="radiogroup">
      {shuffled(activity.statements, activity.id).map((s) => (
        <Tile
          key={s.text}
          role="radio"
          label={s.text}
          disabled={locked}
          state={picked !== s.text ? 'idle' : !locked ? 'picked' : s.right ? 'right' : 'wrong'}
          onPress={() => {
            setPicked(s.text);
            onResult({ right: s.right, why: s.why });
          }}
        />
      ))}
    </View>
  );
}

function Gap({ activity, locked, onResult }: Props<Of<'gap'>>) {
  const [picked, setPicked] = useState<string | null>(null);
  const tight = /^[.,;:!?]/.test(activity.after);
  // Punctuation straight after the blank stays against it, as it would in print.
  const mark = tight ? activity.after[0] : '';
  const rest = tight ? activity.after.slice(1).trim() : activity.after;
  return (
    <View style={{ gap: 22 }}>
      <View
        accessible
        accessibilityLabel={`${activity.before} ${picked ?? 'blank'}${tight ? '' : ' '}${activity.after}`}
        style={styles.sentence}
      >
        <Title size={23}>{activity.before}</Title>
        <View style={styles.blankWithMark}>
          <View style={[styles.blank, picked ? styles.blankFilled : null]}>
            <Title size={23} color={colors.forestDark}>
              {picked ?? '        '}
            </Title>
          </View>
          {mark ? <Title size={23}>{mark}</Title> : null}
        </View>
        {rest ? <Title size={23}>{rest}</Title> : null}
      </View>
      <View style={styles.stack} accessibilityRole="radiogroup">
        {shuffled(activity.options, activity.id).map((o) => (
          <Tile
            key={o}
            center
            role="radio"
            label={o}
            disabled={locked}
            state={
              picked !== o ? 'idle' : !locked ? 'picked' : o === activity.answer ? 'right' : 'wrong'
            }
            onPress={() => {
              setPicked(o);
              onResult({
                right: o === activity.answer,
                why:
                  o === activity.answer
                    ? activity.takeaway
                    : `"${o}" does not fit this line. Read it once more with the other words.`,
              });
            }}
          />
        ))}
      </View>
    </View>
  );
}

function Order({ activity, locked, onResult }: Props<Of<'order'>>) {
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (item: string) => {
    const next = chosen.includes(item) ? chosen.filter((c) => c !== item) : [...chosen, item];
    setChosen(next);
    if (next.length < activity.items.length) return onResult(null);
    const miss = next.findIndex((c, i) => c !== activity.items[i]);
    onResult({
      right: miss === -1,
      why:
        miss === -1
          ? activity.takeaway
          : miss === 0
            ? `It starts with "${activity.items[0]}".`
            : `${miss === 1 ? 'The first is' : `The first ${miss} are`} right. Next comes "${activity.items[miss]}".`,
    });
  };
  return (
    <View style={styles.stack}>
      <Text style={styles.how} maxFontSizeMultiplier={1.5}>
        Tap them in order. Tap again to take one back.
      </Text>
      {shuffled(activity.items, activity.id).map((item) => {
        const at = chosen.indexOf(item);
        return (
          <Tile
            key={item}
            label={item}
            hint={undefined}
            disabled={locked}
            state={
              at === -1
                ? 'idle'
                : !locked
                  ? 'picked'
                  : activity.items[at] === item
                    ? 'right'
                    : 'wrong'
            }
            mark={
              <View
                style={[
                  styles.number,
                  at !== -1 && { backgroundColor: colors.forest, borderColor: colors.forest },
                ]}
              >
                <Text
                  style={[styles.numberText, at !== -1 && { color: '#FFFFFF' }]}
                  maxFontSizeMultiplier={1.2}
                >
                  {at === -1 ? ' ' : at + 1}
                </Text>
              </View>
            }
            onPress={() => toggle(item)}
          />
        );
      })}
    </View>
  );
}

function Match({ activity, locked, onResult }: Props<Of<'match'>>) {
  const [left, setLeft] = useState<string | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const [miss, setMiss] = useState(false);
  const lefts = activity.pairs.map((p) => p.left);
  const rights = shuffled(
    activity.pairs.map((p) => p.right),
    activity.id,
  );
  const answer = (right: string) => {
    if (!left) return;
    const pair = activity.pairs.find((p) => p.left === left)!;
    setLeft(null);
    if (pair.right !== right) return setMiss(true);
    setMiss(false);
    const next = [...found, left];
    setFound(next);
    if (next.length === activity.pairs.length)
      onResult({ right: true, why: activity.takeaway, auto: true });
  };
  const isFound = (right: string) =>
    activity.pairs.some((p) => p.right === right && found.includes(p.left));
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.how} maxFontSizeMultiplier={1.5} accessibilityLiveRegion="polite">
        {miss
          ? 'Those two do not go together. Pick again.'
          : left
            ? `Now find the match for "${left}".`
            : 'Tap one on the left, then its match.'}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.stack, { flex: 1 }]}>
          {lefts.map((l) => (
            <Tile
              key={l}
              grow
              label={l}
              disabled={locked || found.includes(l)}
              state={found.includes(l) ? 'right' : left === l ? 'picked' : 'idle'}
              onPress={() => {
                setMiss(false);
                setLeft(l);
              }}
            />
          ))}
        </View>
        <View style={[styles.stack, { flex: 1 }]}>
          {rights.map((r) => (
            <Tile
              key={r}
              grow
              label={r}
              disabled={locked || !left || isFound(r)}
              state={isFound(r) ? 'right' : 'idle'}
              onPress={() => answer(r)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function Sort({ activity, locked, onResult }: Props<Of<'sort'>>) {
  const [queue, setQueue] = useState(() => shuffled(activity.items, activity.id));
  const [note, setNote] = useState<{ right: boolean; text: string } | null>(null);
  const item = queue[0];
  const total = activity.items.length;
  const put = (bin: 0 | 1) => {
    if (!item) return;
    const right = item.bin === bin;
    const rest = queue.slice(1);
    setNote({
      right,
      text: right ? item.why : `"${item.label}" goes with ${activity.bins[item.bin]}. ${item.why}`,
    });
    // A miss comes round again, so nobody finishes without getting each one right.
    const next = right ? rest : [...rest, item];
    setQueue(next);
    if (next.length === 0) onResult({ right: true, why: activity.takeaway, auto: true });
  };
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.card} accessible accessibilityLiveRegion="polite">
        <Title size={23} center>
          {item?.label ?? 'All sorted'}
        </Title>
        <Text
          style={styles.cardCount}
          maxFontSizeMultiplier={1.4}
        >{`${total - queue.length} of ${total} sorted`}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {activity.bins.map((bin, i) => (
          <Tile
            key={bin}
            grow
            center
            label={bin}
            state="idle"
            disabled={locked || !item}
            onPress={() => put(i as 0 | 1)}
          />
        ))}
      </View>
      {note ? (
        <View
          style={[styles.note, { borderColor: note.right ? colors.forest : colors.clay }]}
          accessible
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.noteText} maxFontSizeMultiplier={1.5}>
            {note.right ? `Yes. ${note.text}` : note.text}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  how: { color: colors.muted, fontSize: 15, lineHeight: 21, minHeight: 21 },
  tile: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  picked: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
  right: { backgroundColor: colors.forestSoft, borderColor: colors.forest },
  wrong: { backgroundColor: colors.claySoft, borderColor: colors.clay, borderStyle: 'dashed' },
  tileText: { color: colors.ink, fontWeight: '600' },
  tileHint: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  number: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.display, fontSize: 16, lineHeight: 22, color: colors.ink },
  sentence: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 8 },
  blankWithMark: { flexDirection: 'row', alignItems: 'flex-end' },
  blank: {
    minWidth: 96,
    borderBottomWidth: 4,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  // Once filled, the blank hugs the words, so what follows sits where it would in print.
  blankFilled: { minWidth: 0, paddingHorizontal: 2, borderColor: colors.forest },
  card: {
    minHeight: 132,
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldEdge,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardCount: { color: colors.warning, fontSize: 14 },
  note: { borderLeftWidth: 5, paddingLeft: 12, paddingVertical: 4 },
  noteText: { color: colors.ink, fontSize: 16, lineHeight: 23 },
});
