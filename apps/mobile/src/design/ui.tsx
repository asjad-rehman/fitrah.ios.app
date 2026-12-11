import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useRef, useState } from 'react';
import type { ComponentRef, PropsWithChildren, RefObject } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SourceRecord } from '../content/schema';
import { useGuest } from '../state/guest-context';
import type { BadgeIconKind } from '../state/milestones';
import { colors, fonts, radii, shadows, spacing } from './tokens';

export type ScreenScrollRef = ComponentRef<typeof ScrollView>;

export function Screen({
  children,
  scroll = true,
  scrollRef,
  contentStyle,
}: PropsWithChildren<{
  scroll?: boolean;
  scrollRef?: RefObject<ScreenScrollRef | null>;
  contentStyle?: StyleProp<ViewStyle>;
}>) {
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const basePadding = {
    paddingTop: Math.max(spacing.md, insets.top > 0 ? spacing.sm : spacing.md),
    paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.xl),
  };

  if (!scroll) {
    return (
      <View style={[styles.root, styles.screenStatic, basePadding, contentStyle]}>{children}</View>
    );
  }

  // iOS insets the ScrollView natively and scrolls to the focused field. Android
  // draws behind the keyboard, so the view is shrunk by hand; it is measured from
  // below the header, which the offset accounts for.
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
      enabled={Platform.OS === 'android'}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        style={styles.root}
        contentContainerStyle={[styles.screenScroll, basePadding, contentStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Shown before any navigator mounts, so it handles its own full-screen layout. */
export function LoadingScreen() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading saved progress from this device"
      style={styles.loading}
    >
      <SabiloEmblem size={56} color={colors.gold} />
    </View>
  );
}

/**
 * Pure geometric 8-point Khatam star emblem — Sabilo's signature motif.
 * Uses only native RN Views (zero external/unlicensed assets).
 */
export function SabiloEmblem({
  size = 44,
  color = colors.goldLight,
  innerColor = colors.forest,
}: {
  size?: number;
  color?: ColorValue;
  innerColor?: ColorValue;
}) {
  const sq = Math.round(size * 0.66);
  const dot = Math.max(6, Math.round(size * 0.24));
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={{
          position: 'absolute',
          width: sq,
          height: sq,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: sq,
          height: sq,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundColor: color,
          borderWidth: 1.5,
          borderColor: innerColor,
        }}
      />
    </View>
  );
}

/**
 * Crisp geometric icons for stages, pathways, and knowledge badges (no emojis).
 */
export function PathIcon({
  kind,
  color = colors.forest,
  bg = colors.forestSoft,
  size = 40,
}: {
  kind: BadgeIconKind | 'arch' | 'shield' | 'lock';
  color?: ColorValue;
  bg?: ColorValue;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {kind === 'compass' ? (
        <View style={iconStyles.wrap}>
          <View style={[iconStyles.circle, { borderColor: color }]} />
          <View style={[iconStyles.diamond, { backgroundColor: color }]} />
        </View>
      ) : kind === 'book' ? (
        <View style={iconStyles.bookRow}>
          <View style={[iconStyles.page, { borderColor: color }]} />
          <View style={[iconStyles.page, { borderColor: color }]} />
        </View>
      ) : kind === 'star' ? (
        <SabiloEmblem size={Math.round(size * 0.62)} color={color} innerColor={bg} />
      ) : kind === 'droplet' ? (
        <View
          style={{
            width: 14,
            height: 14,
            borderTopLeftRadius: 2,
            borderTopRightRadius: 10,
            borderBottomLeftRadius: 10,
            borderBottomRightRadius: 10,
            borderWidth: 2.2,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
            marginTop: 3,
          }}
        />
      ) : kind === 'crescent' ? (
        <View style={iconStyles.wrap}>
          <View
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: bg,
              right: 2,
              top: 1,
            }}
          />
        </View>
      ) : kind === 'arch' ? (
        <View
          style={{
            width: 15,
            height: 17,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            borderWidth: 2.2,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingBottom: 2,
          }}
        >
          <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: color }} />
        </View>
      ) : kind === 'shield' ? (
        <View
          style={{
            width: 16,
            height: 17,
            borderTopLeftRadius: 4,
            borderTopRightRadius: 4,
            borderBottomLeftRadius: 9,
            borderBottomRightRadius: 9,
            borderWidth: 2.2,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: 6, height: 2, backgroundColor: color }} />
        </View>
      ) : (
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              width: 9,
              height: 6,
              borderTopLeftRadius: 5,
              borderTopRightRadius: 5,
              borderWidth: 2,
              borderBottomWidth: 0,
              borderColor: color,
            }}
          />
          <View
            style={{
              width: 13,
              height: 9,
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        </View>
      )}
    </View>
  );
}

const iconStyles = StyleSheet.create({
  wrap: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  diamond: {
    position: 'absolute',
    width: 6,
    height: 6,
    transform: [{ rotate: '45deg' }],
  },
  bookRow: { flexDirection: 'row', gap: 2, alignItems: 'center' },
  page: { width: 8, height: 14, borderRadius: 2, borderWidth: 2 },
});

export function Eyebrow({ children, onDark = false }: PropsWithChildren<{ onDark?: boolean }>) {
  const { textMultiplier } = useGuest();
  return (
    <Text
      style={[
        styles.eyebrow,
        onDark && styles.eyebrowOnDark,
        { fontSize: Math.round(12 * textMultiplier) },
      ]}
      maxFontSizeMultiplier={1.4}
    >
      {children}
    </Text>
  );
}

export function Heading({ children, onDark = false }: PropsWithChildren<{ onDark?: boolean }>) {
  const { textMultiplier } = useGuest();
  return (
    <Text
      style={[
        styles.heading,
        onDark && styles.headingOnDark,
        {
          fontSize: Math.round(28 * textMultiplier),
          lineHeight: Math.round(34 * textMultiplier),
        },
      ]}
      accessibilityRole="header"
      maxFontSizeMultiplier={1.5}
    >
      {children}
    </Text>
  );
}

export function Subheading({ children, onDark = false }: PropsWithChildren<{ onDark?: boolean }>) {
  const { textMultiplier } = useGuest();
  return (
    <Text
      style={[
        styles.subheading,
        onDark && styles.headingOnDark,
        {
          fontSize: Math.round(19 * textMultiplier),
          lineHeight: Math.round(25 * textMultiplier),
        },
      ]}
      accessibilityRole="header"
      maxFontSizeMultiplier={1.5}
    >
      {children}
    </Text>
  );
}

export function Body({
  children,
  muted = false,
  onDark = false,
}: PropsWithChildren<{ muted?: boolean; onDark?: boolean }>) {
  const { textMultiplier } = useGuest();
  return (
    <Text
      style={[
        styles.body,
        muted && styles.bodyMuted,
        onDark && (muted ? styles.bodyMutedOnDark : styles.bodyOnDark),
        {
          fontSize: Math.round(16 * textMultiplier),
          lineHeight: Math.round(24 * textMultiplier),
        },
      ]}
      maxFontSizeMultiplier={1.6}
    >
      {children}
    </Text>
  );
}

export function HeroCard({
  children,
  tone = 'forest',
  style,
}: PropsWithChildren<{ tone?: 'forest' | 'teal' | 'plum'; style?: StyleProp<ViewStyle> }>) {
  return (
    <View
      style={[
        styles.heroCard,
        tone === 'teal' && styles.heroTeal,
        tone === 'plum' && styles.heroPlum,
        shadows.hero,
        style,
      ]}
    >
      <View style={styles.heroCornerGlow} pointerEvents="none" />
      {children}
    </View>
  );
}

export function Card({
  children,
  tone = 'default',
  style,
}: PropsWithChildren<{
  tone?: 'default' | 'parchment' | 'forest' | 'teal' | 'plum';
  style?: StyleProp<ViewStyle>;
}>) {
  return (
    <View
      style={[
        styles.card,
        tone === 'parchment' && styles.cardParchment,
        tone === 'forest' && styles.cardForest,
        tone === 'teal' && styles.cardTeal,
        tone === 'plum' && styles.cardPlum,
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Tactile pressed-stone button with subtle 3D bottom lip & spring press feedback
 * (respects effectiveReduceMotion).
 */
export function Action({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'secondary' | 'danger' | 'text' | 'onDark';
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const { textMultiplier, effectiveReduceMotion } = useGuest();
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    if (effectiveReduceMotion) return;
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        style={({ pressed }) => [
          styles.button,
          variant === 'primary' && styles.buttonPrimary,
          variant === 'gold' && styles.buttonGold,
          variant === 'secondary' && styles.buttonSecondary,
          variant === 'danger' && styles.buttonDanger,
          variant === 'text' && styles.buttonText,
          variant === 'onDark' && styles.buttonOnDark,
          pressed && !disabled && styles.buttonPressed,
          disabled && styles.buttonDisabled,
        ]}
      >
        <Text
          style={[
            styles.buttonLabel,
            (variant === 'primary' || variant === 'danger' || variant === 'gold') &&
              styles.buttonLabelLight,
            variant === 'onDark' && styles.buttonLabelOnDark,
            (variant === 'secondary' || variant === 'text') && styles.buttonLabelDark,
            disabled && styles.buttonLabelDisabled,
            { fontSize: Math.round(16 * textMultiplier) },
          ]}
          maxFontSizeMultiplier={1.4}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function Notice({
  title,
  children,
  tone = 'info',
}: PropsWithChildren<{
  title: string;
  tone?: 'info' | 'review' | 'success' | 'error';
}>) {
  const { textMultiplier } = useGuest();
  return (
    <View
      style={[
        styles.notice,
        tone === 'review' && styles.noticeReview,
        tone === 'success' && styles.noticeSuccess,
        tone === 'error' && styles.noticeError,
      ]}
      accessible
    >
      <Text
        style={[
          styles.noticeTitle,
          tone === 'review' && { color: colors.warning },
          tone === 'success' && { color: colors.success },
          tone === 'error' && { color: colors.error },
          { fontSize: Math.round(15 * textMultiplier) },
        ]}
        maxFontSizeMultiplier={1.4}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.noticeBody,
          {
            fontSize: Math.round(14 * textMultiplier),
            lineHeight: Math.round(21 * textMultiplier),
          },
        ]}
        maxFontSizeMultiplier={1.5}
      >
        {children}
      </Text>
    </View>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'review' | 'completed' | 'active' | 'onDark';
}) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'review' && styles.badgeReview,
        tone === 'completed' && styles.badgeCompleted,
        tone === 'active' && styles.badgeActive,
        tone === 'onDark' && styles.badgeOnDark,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          tone === 'review' && { color: colors.warning },
          tone === 'completed' && { color: colors.success },
          tone === 'active' && { color: colors.forest },
          tone === 'onDark' && { color: colors.goldLight },
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * Segmented Duolingo-inspired progress indicator for short interactive sessions.
 */
export function SegmentedProgressBar({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label: string;
}) {
  const clamped = Math.max(0, Math.min(current, total));
  return (
    <View
      style={styles.progressWrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: clamped, text: `${clamped} of ${total}` }}
    >
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
        <Text style={styles.progressCount} maxFontSizeMultiplier={1.3}>
          {clamped}/{total}
        </Text>
      </View>
      <View style={styles.segmentRow}>
        {Array.from({ length: Math.max(1, total) }).map((_, i) => {
          const filled = i < clamped;
          const isCurrent = i === clamped - 1;
          return (
            <View
              key={i}
              style={[
                styles.segment,
                filled && styles.segmentFilled,
                isCurrent && styles.segmentCurrent,
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

export function ProgressBar({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label: string;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <View
      style={styles.progressWrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: current, text: `${current} of ${total}` }}
    >
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
        <Text style={styles.progressCount} maxFontSizeMultiplier={1.3}>
          {current}/{total}
        </Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

/**
 * Tactile choice card with letter badge (A/B/C), 3D-lite bottom edge, and clear state.
 */
export function ChoiceCard({
  label,
  hint,
  indexLabel,
  selected,
  state = 'idle',
  disabled = false,
  onSelect,
}: {
  label: string;
  hint?: string;
  indexLabel?: string;
  selected: boolean;
  state?: 'idle' | 'selected' | 'correct' | 'incorrect';
  disabled?: boolean;
  onSelect: () => void;
}) {
  const { textMultiplier } = useGuest();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.choice,
        (selected || state === 'selected') && styles.choiceSelected,
        state === 'correct' && styles.choiceCorrect,
        state === 'incorrect' && styles.choiceIncorrect,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <View
        style={[
          styles.choiceBadge,
          (selected || state === 'selected') && styles.choiceBadgeSelected,
          state === 'correct' && styles.choiceBadgeCorrect,
          state === 'incorrect' && styles.choiceBadgeIncorrect,
        ]}
      >
        <Text
          style={[
            styles.choiceBadgeText,
            (selected || state === 'selected' || state === 'correct' || state === 'incorrect') &&
              styles.choiceBadgeTextActive,
          ]}
        >
          {state === 'correct' ? '✓' : state === 'incorrect' ? '!' : (indexLabel ?? '•')}
        </Text>
      </View>
      <View style={styles.choiceTextWrap}>
        <Text
          style={[
            styles.choiceLabel,
            {
              fontSize: Math.round(16 * textMultiplier),
              lineHeight: Math.round(22 * textMultiplier),
            },
          ]}
          maxFontSizeMultiplier={1.5}
        >
          {label}
        </Text>
        {hint ? (
          <Text
            style={[styles.choiceHint, { fontSize: Math.round(14 * textMultiplier) }]}
            maxFontSizeMultiplier={1.4}
          >
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function FeedbackBanner({
  result,
  message,
  takeaway,
}: {
  result: 'correct' | 'incorrect';
  message: string;
  takeaway?: string;
}) {
  const { textMultiplier } = useGuest();
  return (
    <View
      style={[
        styles.feedback,
        result === 'correct' ? styles.feedbackCorrect : styles.feedbackIncorrect,
      ]}
      accessibilityLiveRegion="polite"
      accessible
    >
      <Text
        style={[
          styles.feedbackTitle,
          {
            color: result === 'correct' ? colors.success : colors.warning,
            fontSize: Math.round(16 * textMultiplier),
          },
        ]}
      >
        {result === 'correct' ? 'Well observed' : 'Take another look'}
      </Text>
      <Text
        style={[
          styles.feedbackBody,
          {
            fontSize: Math.round(15 * textMultiplier),
            lineHeight: Math.round(22 * textMultiplier),
          },
        ]}
      >
        {message}
      </Text>
      {result === 'correct' && takeaway ? (
        <View style={styles.takeawayBox}>
          <Text style={styles.takeawayLabel}>KEY TAKEAWAY</Text>
          <Text style={[styles.feedbackTakeaway, { fontSize: Math.round(14 * textMultiplier) }]}>
            {takeaway}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function ArabicPassage({
  label,
  arabic,
  transliteration,
  translation,
  showTransliteration = true,
}: {
  label?: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  showTransliteration?: boolean;
}) {
  const { textMultiplier } = useGuest();
  return (
    <View style={styles.arabicBox}>
      <View style={styles.arabicTopRow}>
        {label ? <Text style={styles.arabicLabel}>{label}</Text> : <View />}
        <View style={styles.arabicCornerAccent} />
      </View>
      <Text
        style={[
          styles.arabicText,
          {
            fontSize: Math.round(28 * textMultiplier),
            // Tall enough for stacked vowel marks; 46 cut them off above and below.
            lineHeight: Math.round(68 * textMultiplier),
          },
        ]}
        accessibilityLanguage="ar"
        maxFontSizeMultiplier={1.5}
      >
        {arabic}
      </Text>
      {showTransliteration && transliteration ? (
        <Text
          style={[styles.transliteration, { fontSize: Math.round(15 * textMultiplier) }]}
          maxFontSizeMultiplier={1.5}
        >
          {transliteration}
        </Text>
      ) : null}
      <Text
        style={[styles.translation, { fontSize: Math.round(15 * textMultiplier) }]}
        maxFontSizeMultiplier={1.5}
      >
        “{translation}”
      </Text>
    </View>
  );
}

/**
 * Collapsible disclosure card to keep reading screens focused while keeping
 * scholarly sources & scope notes one tap away.
 */
export function CollapsibleSection({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: PropsWithChildren<{ title: string; subtitle?: string; defaultOpen?: boolean }>) {
  const [open, setOpen] = useState(defaultOpen);
  const { textMultiplier } = useGuest();
  return (
    <View style={styles.collapsible}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={styles.collapsibleHeader}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.collapsibleTitle, { fontSize: Math.round(14 * textMultiplier) }]}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.collapsibleSub}>{subtitle}</Text> : null}
        </View>
        <Text style={styles.collapsibleChevron}>{open ? 'Hide' : 'Show'}</Text>
      </Pressable>
      {open ? <View style={styles.collapsibleBody}>{children}</View> : null}
    </View>
  );
}

export function SourceCitationCard({ source }: { source: SourceRecord }) {
  const { textMultiplier } = useGuest();
  const isVerified =
    source.verificationStatus === 'verified' && source.type !== 'editorial_placeholder';
  return (
    <View style={styles.sourceCard} accessible>
      <View style={styles.sourceHeader}>
        <Text
          style={[styles.sourceWork, { fontSize: Math.round(14 * textMultiplier) }]}
          maxFontSizeMultiplier={1.4}
        >
          {source.work}
        </Text>
        <StatusBadge
          label={isVerified ? 'Verified' : 'Pending'}
          tone={isVerified ? 'completed' : 'review'}
        />
      </View>
      <Text style={[styles.sourceMeta, { fontSize: Math.round(13 * textMultiplier) }]}>
        {source.locator}
      </Text>
      {source.translationAttribution ? (
        <Text style={[styles.sourceMeta, { fontSize: Math.round(13 * textMultiplier) }]}>
          Attribution: {source.translationAttribution}
        </Text>
      ) : null}
    </View>
  );
}

export function BadgeMedallion({
  title,
  progressLabel,
  icon,
  earned,
}: {
  title: string;
  progressLabel: string;
  icon: BadgeIconKind;
  earned: boolean;
}) {
  return (
    <View style={[styles.medallionCard, earned && styles.medallionEarned]} accessible>
      <PathIcon
        kind={icon}
        size={40}
        color={earned ? colors.goldDark : colors.muted}
        bg={earned ? colors.goldSoft : colors.surfaceMuted}
      />
      <Text style={[styles.medallionTitle, !earned && styles.medallionTitleMuted]}>{title}</Text>
      <Text style={styles.medallionSub}>{progressLabel}</Text>
    </View>
  );
}

/**
 * Unmistakable persistent non-authoritative banner on every draft screen.
 */
export function SandboxBanner({ onExit }: { onExit: () => void }) {
  return (
    <View style={styles.sandboxBanner} accessibilityRole="alert">
      <View style={styles.sandboxTextWrap}>
        <Text style={styles.sandboxTitle}>DRAFT REVIEW SANDBOX · NON-AUTHORITATIVE</Text>
        <Text style={styles.sandboxCopy}>
          Unreviewed preview fixtures only — not published Sabilo religious guidance.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Exit Draft Review Sandbox"
        onPress={onExit}
        style={styles.sandboxExit}
      >
        <Text style={styles.sandboxExitText}>Exit</Text>
      </Pressable>
    </View>
  );
}

export function FadeStepView({
  stepKey,
  children,
}: PropsWithChildren<{ stepKey: string | number }>) {
  const { effectiveReduceMotion } = useGuest();
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (effectiveReduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(10);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [stepKey, effectiveReduceMotion, opacity, translateY]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }], gap: spacing.lg }}>
      {children}
    </Animated.View>
  );
}

export function TabGlyph({
  kind,
  color,
  focused,
}: {
  kind: 'journey' | 'practice' | 'ask' | 'profile';
  color: ColorValue;
  focused: boolean;
}) {
  return (
    <View
      style={[
        styles.glyphWrap,
        focused && { backgroundColor: colors.forestSoft, borderRadius: 10 },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {kind === 'journey' ? (
        <View style={[styles.glyphCircle, { borderColor: color }]}>
          <View style={[styles.glyphDot, { backgroundColor: color }]} />
        </View>
      ) : kind === 'practice' ? (
        <View style={styles.glyphBars}>
          <View style={[styles.glyphBar, { backgroundColor: color, width: 14 }]} />
          <View style={[styles.glyphBar, { backgroundColor: color, width: 10 }]} />
          <View style={[styles.glyphBar, { backgroundColor: color, width: 14 }]} />
        </View>
      ) : kind === 'ask' ? (
        <View style={[styles.glyphBubble, { borderColor: color }]}>
          <View style={[styles.glyphDotSmall, { backgroundColor: color }]} />
        </View>
      ) : (
        <View style={styles.glyphProfile}>
          <View style={[styles.glyphHead, { borderColor: color }]} />
          <View style={[styles.glyphShoulders, { borderColor: color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  screenScroll: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  screenStatic: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  eyebrow: {
    color: colors.goldDark,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  eyebrowOnDark: { color: colors.goldLight },
  heading: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontWeight: '700',
  },
  headingOnDark: { color: colors.inkOnDark },
  subheading: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontWeight: '700',
  },
  body: {
    color: colors.ink,
    fontFamily: fonts.body,
  },
  bodyMuted: { color: colors.muted },
  bodyOnDark: { color: colors.inkOnDark },
  bodyMutedOnDark: { color: colors.mutedOnDark },
  heroCard: {
    backgroundColor: colors.forest,
    borderRadius: radii.card,
    padding: spacing.xl,
    gap: spacing.md,
    overflow: 'hidden',
  },
  heroTeal: { backgroundColor: colors.teal },
  heroPlum: { backgroundColor: colors.plum },
  heroCornerGlow: {
    position: 'absolute',
    right: -36,
    top: -36,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(232, 197, 132, 0.12)',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  cardParchment: {
    backgroundColor: colors.parchment,
    borderColor: colors.goldBorder,
  },
  cardForest: {
    backgroundColor: colors.forestSoft,
    borderColor: colors.forestBorder,
  },
  cardTeal: {
    backgroundColor: colors.tealSoft,
    borderColor: colors.tealBorder,
  },
  cardPlum: {
    backgroundColor: colors.plumSoft,
    borderColor: colors.plumBorder,
  },
  button: {
    alignItems: 'center',
    borderRadius: radii.control,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  buttonPrimary: {
    backgroundColor: colors.forest,
    borderBottomWidth: 3,
    borderBottomColor: colors.forestDark,
  },
  buttonGold: {
    backgroundColor: colors.gold,
    borderBottomWidth: 3,
    borderBottomColor: colors.goldDark,
  },
  buttonOnDark: {
    backgroundColor: colors.goldLight,
    borderBottomWidth: 3,
    borderBottomColor: colors.gold,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderBottomColor: colors.borderStrong,
  },
  buttonDanger: {
    backgroundColor: colors.error,
    borderBottomWidth: 3,
    borderBottomColor: colors.errorDark,
  },
  buttonText: { backgroundColor: 'transparent', minHeight: 48 },
  buttonPressed: { opacity: 0.9 },
  buttonDisabled: { opacity: 0.45 },
  buttonLabel: { fontWeight: '700', textAlign: 'center' },
  buttonLabelLight: { color: colors.surface },
  buttonLabelOnDark: { color: colors.forestDark },
  buttonLabelDark: { color: colors.forest },
  buttonLabelDisabled: { color: colors.muted },
  notice: {
    backgroundColor: colors.forestSoft,
    borderColor: colors.forestBorder,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  noticeReview: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.goldBorder,
  },
  noticeSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: colors.forestBorder,
  },
  noticeError: {
    backgroundColor: colors.errorSoft,
    borderColor: '#E8BBB6',
  },
  noticeTitle: { color: colors.forest, fontWeight: '700' },
  noticeBody: { color: colors.ink },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeReview: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  badgeCompleted: { backgroundColor: colors.successSoft },
  badgeActive: { backgroundColor: colors.forestSoft },
  badgeOnDark: {
    backgroundColor: 'rgba(232, 197, 132, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(232, 197, 132, 0.4)',
  },
  badgeText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  progressWrap: { gap: spacing.xs },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  progressCount: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  segmentRow: { flexDirection: 'row', gap: 6 },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.parchment,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentFilled: {
    backgroundColor: colors.forest,
    borderColor: colors.forest,
  },
  segmentCurrent: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  progressTrack: {
    backgroundColor: colors.parchment,
    borderRadius: radii.pill,
    height: 10,
    overflow: 'hidden',
  },
  progressFill: { backgroundColor: colors.forest, borderRadius: radii.pill, height: '100%' },
  choice: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderBottomColor: colors.borderStrong,
    borderRadius: radii.control,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 60,
    padding: spacing.md,
  },
  choiceSelected: {
    backgroundColor: colors.forestSoft,
    borderColor: colors.forest,
    borderBottomColor: colors.forestDark,
  },
  choiceCorrect: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
    borderBottomColor: colors.successDark,
  },
  choiceIncorrect: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.gold,
    borderBottomColor: colors.goldDark,
  },
  choiceBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceBadgeSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  choiceBadgeCorrect: { backgroundColor: colors.success, borderColor: colors.success },
  choiceBadgeIncorrect: { backgroundColor: colors.gold, borderColor: colors.gold },
  choiceBadgeText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  choiceBadgeTextActive: { color: colors.surface },
  choiceTextWrap: { flex: 1, gap: 2 },
  choiceLabel: { color: colors.ink, fontWeight: '600' },
  choiceHint: { color: colors.muted },
  feedback: {
    borderRadius: radii.control,
    borderWidth: 1.5,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  feedbackCorrect: { backgroundColor: colors.successSoft, borderColor: colors.success },
  feedbackIncorrect: { backgroundColor: colors.warningSoft, borderColor: colors.gold },
  feedbackTitle: { fontWeight: '700' },
  feedbackBody: { color: colors.ink },
  takeawayBox: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
    gap: 4,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
  },
  takeawayLabel: {
    color: colors.goldDark,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  feedbackTakeaway: { color: colors.ink, fontWeight: '600' },
  arabicBox: {
    backgroundColor: colors.parchment,
    borderColor: colors.goldBorder,
    borderRadius: radii.control,
    borderWidth: 1.5,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  arabicTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  arabicLabel: {
    color: colors.goldDark,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  arabicCornerAccent: {
    width: 10,
    height: 10,
    borderWidth: 1.5,
    borderColor: colors.gold,
    transform: [{ rotate: '45deg' }],
  },
  arabicText: {
    color: colors.forest,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  transliteration: { color: colors.muted, fontStyle: 'italic' },
  translation: { color: colors.ink, fontWeight: '500' },
  collapsible: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    overflow: 'hidden',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 48,
    gap: spacing.sm,
  },
  collapsibleTitle: { color: colors.ink, fontWeight: '700' },
  collapsibleSub: { color: colors.muted, fontSize: 12 },
  collapsibleChevron: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  collapsibleBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  sourceCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  sourceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sourceWork: { color: colors.ink, fontWeight: '700', flex: 1 },
  sourceMeta: { color: colors.muted },
  medallionCard: {
    width: 132,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  medallionEarned: {
    borderColor: colors.goldBorder,
    backgroundColor: '#FFFDF7',
  },
  medallionTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  medallionTitleMuted: { color: colors.muted },
  medallionSub: { color: colors.muted, fontSize: 12 },
  sandboxBanner: {
    alignItems: 'center',
    backgroundColor: colors.warningSoft,
    borderColor: colors.gold,
    borderRadius: radii.control,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  sandboxTextWrap: { flex: 1, gap: 2 },
  sandboxTitle: { color: colors.warning, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  sandboxCopy: { color: colors.ink, fontSize: 13 },
  sandboxExit: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
    borderRadius: radii.pill,
    borderWidth: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  sandboxExitText: { color: colors.warning, fontSize: 13, fontWeight: '700' },
  glyphWrap: { width: 32, height: 26, alignItems: 'center', justifyContent: 'center' },
  glyphCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphDot: { width: 6, height: 6, borderRadius: 3 },
  glyphBars: { gap: 3, alignItems: 'flex-start' },
  glyphBar: { height: 2.2, borderRadius: 2 },
  glyphBubble: {
    width: 18,
    height: 15,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphDotSmall: { width: 4, height: 4, borderRadius: 2 },
  glyphProfile: { alignItems: 'center', gap: 2 },
  glyphHead: { width: 8, height: 8, borderRadius: 4, borderWidth: 2 },
  glyphShoulders: {
    width: 16,
    height: 7,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 0,
  },
});
