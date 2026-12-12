import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Activity } from '../../content/activities';
import type { HostName } from '../../content/world';
import { Character } from '../../design/characters';
import { haptic } from '../../design/feedback';
import { Bubble, Meter } from '../../design/game-ui';
import { Close } from '../../design/icons';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { Action, type ScreenScrollRef } from '../../design/ui';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';
import { ActivityView, type Result } from './activity-view';

/** Close button, progress, scrolling middle, and a bar that never moves. */
export function PlayerFrame({
  current,
  total,
  label,
  color,
  onClose,
  banner,
  scrollRef,
  footer,
  children,
}: {
  current: number;
  total: number;
  label: string;
  color?: string;
  onClose: () => void;
  banner?: ReactNode;
  scrollRef?: RefObject<ScreenScrollRef | null>;
  footer: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={styles.close}
        >
          <Close />
        </Pressable>
        <Meter value={current} total={total} color={color} label={label} />
        {/* With nothing to count, such as an empty review, the bar stays empty and unlabelled. */}
        {total > 0 ? (
          <Text
            style={styles.count}
            maxFontSizeMultiplier={1.2}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {`${current}/${total}`}
          </Text>
        ) : null}
      </View>
      {banner}
      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.body}>
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: 14 + insets.bottom }]}>{children}</View>;
}

const PRAISE = ["That's it.", 'You got it.', 'Exactly.', 'Well worked out.'];

/**
 * Runs one exercise: the prompt, the attempt, and the reply. A wrong answer explains
 * itself and can be tried again, with nothing lost.
 */
export function useExercise(
  activity: Activity | undefined,
  host: HostName,
  nextLabel: string,
  onNext: () => void,
) {
  const { send } = useGame();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setResult(null);
    setChecked(false);
  }, [activity?.id]);

  if (!activity) return null;

  const settle = (r: Result) => {
    setChecked(true);
    if (r.right) {
      haptic.success();
      send({ type: 'right' });
    }
    AccessibilityInfo.announceForAccessibility(`${r.right ? 'Correct.' : 'Try again.'} ${r.why}`);
  };
  const mood = !checked ? 'thinking' : result?.right ? 'celebrating' : 'encouraging';

  const body = (
    <View style={{ gap: 20 }}>
      <View style={styles.prompt}>
        <Character name={host} mood={mood} size={92} />
        <Bubble>
          <Title size={20} header>
            {activity.prompt}
          </Title>
        </Bubble>
      </View>
      <ActivityView
        key={`${activity.id}-${attempt}`}
        activity={activity}
        locked={checked}
        onResult={(r) => {
          setResult(r);
          if (r?.auto) settle(r);
        }}
      />
    </View>
  );

  const footer =
    checked && result ? (
      <ReplySheet right={result.right}>
        <Title size={22} color={result.right ? colors.forestDark : colors.errorDark}>
          {result.right ? PRAISE[activity.id.length % PRAISE.length] : 'Take another look'}
        </Title>
        <Text style={styles.reply} maxFontSizeMultiplier={1.5}>
          {result.why}
        </Text>
        {result.right && activity.takeaway !== result.why ? (
          <Text style={[styles.reply, { fontWeight: '700' }]} maxFontSizeMultiplier={1.5}>
            {activity.takeaway}
          </Text>
        ) : null}
        {result.right ? (
          <Action label={nextLabel} onPress={onNext} />
        ) : (
          <Action
            label="Try again"
            variant="danger"
            onPress={() => {
              setAttempt((n) => n + 1);
              setResult(null);
              setChecked(false);
            }}
          />
        )}
      </ReplySheet>
    ) : (
      <Footer>
        <Action label="Check answer" disabled={!result} onPress={() => result && settle(result)} />
      </Footer>
    );
  return { body, footer };
}

function ReplySheet({ right, children }: { right: boolean; children: ReactNode }) {
  const { effectiveReduceMotion } = useGuest();
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(effectiveReduceMotion ? 0 : 1)).current;
  useEffect(() => {
    if (!effectiveReduceMotion) {
      Animated.spring(rise, {
        toValue: 0,
        speed: 26,
        bounciness: 5,
        useNativeDriver: true,
      }).start();
    }
  }, [effectiveReduceMotion, rise]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.sheet,
        {
          backgroundColor: right ? colors.forestSoft : colors.claySoft,
          paddingBottom: 18 + insets.bottom,
        },
        {
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 16,
    backgroundColor: colors.canvas,
  },
  close: { width: 52, height: 56, alignItems: 'center', justifyContent: 'center' },
  count: { color: colors.muted, fontSize: 14, fontWeight: '700', minWidth: 34, textAlign: 'right' },
  body: { padding: 18, paddingBottom: 36, gap: 16, flexGrow: 1 },
  footer: {
    padding: 14,
    gap: 8,
    borderTopWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sheet: { padding: 18, gap: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  reply: { color: colors.ink, fontSize: 16, lineHeight: 24 },
});
