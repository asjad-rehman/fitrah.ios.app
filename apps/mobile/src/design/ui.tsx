import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useRef, useState } from 'react';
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
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SourceRecord } from '../content/schema';
import { useGuest } from '../state/guest-context';
import { Character } from './characters';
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
      <Character name="fanoos" mood="happy" size={120} />
    </View>
  );
}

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
            (variant === 'primary' || variant === 'danger') && styles.buttonLabelLight,
            (variant === 'onDark' || variant === 'gold') && styles.buttonLabelOnDark,
            (variant === 'secondary' || variant === 'text') && styles.buttonLabelDark,
            disabled && styles.buttonLabelDisabled,
            { fontSize: Math.round(18 * textMultiplier) },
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
  // Text with vowel marks needs taller lines than text without them.
  const marked = (arabic.match(/[\u064B-\u0652\u0670]/g)?.length ?? 0) > arabic.length / 10;
  return (
    <View style={styles.arabicBox}>
      <View style={styles.arabicTopRow}>
        {label ? <Text style={styles.arabicLabel}>{label}</Text> : <View />}
      </View>
      <Text
        style={[
          styles.arabicText,
          {
            fontSize: Math.round((marked ? 30 : 28) * textMultiplier),
            // Tall enough for stacked vowel marks; 46 cut them off above and below.
            lineHeight: Math.round((marked ? 66 : 52) * textMultiplier),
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
        style={[
          styles.translation,
          {
            fontSize: Math.round(16 * textMultiplier),
            lineHeight: Math.round(24 * textMultiplier),
          },
        ]}
        maxFontSizeMultiplier={1.5}
      >
        {translation}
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
  onOpen,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  onOpen?: () => void;
}>) {
  const [open, setOpen] = useState(defaultOpen);
  const { textMultiplier } = useGuest();
  return (
    <View style={styles.collapsible}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}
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

/**
 * Unmistakable persistent non-authoritative banner on every draft screen.
 */
export function SandboxBanner({ onExit }: { onExit: () => void }) {
  return (
    <View style={styles.sandboxBanner}>
      <View style={styles.sandboxTextWrap} accessible accessibilityRole="alert">
        <Text style={styles.sandboxTitle} maxFontSizeMultiplier={1.4}>
          Draft review sandbox
        </Text>
        <Text style={styles.sandboxCopy} maxFontSizeMultiplier={1.4}>
          No scholar has reviewed this. Not guidance.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Exit Draft Review Sandbox"
        onPress={onExit}
        style={styles.sandboxExit}
      >
        <Text style={styles.sandboxExitText} maxFontSizeMultiplier={1.4}>
          Exit
        </Text>
      </Pressable>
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
    fontFamily: fonts.displaySemi,
  },
  eyebrowOnDark: { color: colors.goldLight },
  headingOnDark: { color: colors.inkOnDark },
  subheading: {
    color: colors.ink,
    fontFamily: fonts.display,
  },
  body: {
    color: colors.ink,
    fontFamily: fonts.body,
  },
  bodyMuted: { color: colors.muted },
  bodyOnDark: { color: colors.inkOnDark },
  bodyMutedOnDark: { color: colors.mutedOnDark },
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
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  buttonPrimary: {
    backgroundColor: colors.forest,
    borderBottomWidth: 4,
    borderBottomColor: colors.forestDark,
  },
  buttonGold: {
    backgroundColor: colors.gold,
    borderBottomWidth: 4,
    borderBottomColor: colors.goldEdge,
  },
  buttonOnDark: {
    backgroundColor: colors.gold,
    borderBottomWidth: 4,
    borderBottomColor: colors.goldEdge,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderBottomColor: colors.borderStrong,
  },
  buttonDanger: {
    backgroundColor: colors.error,
    borderBottomWidth: 4,
    borderBottomColor: colors.errorDark,
  },
  buttonText: { backgroundColor: 'transparent', minHeight: 48 },
  buttonPressed: { borderBottomWidth: 2, marginTop: 2 },
  // Solid and legible: a switched-off button often explains why it is off.
  buttonDisabled: { backgroundColor: colors.border, borderBottomColor: colors.borderStrong },
  buttonLabel: { fontFamily: fonts.display, textAlign: 'center' },
  buttonLabelLight: { color: colors.surface },
  buttonLabelOnDark: { color: colors.goldInk },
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
  progressTrack: {
    backgroundColor: colors.parchment,
    borderRadius: radii.pill,
    height: 10,
    overflow: 'hidden',
  },
  progressFill: { backgroundColor: colors.forest, borderRadius: radii.pill, height: '100%' },
  arabicBox: {
    backgroundColor: colors.surface,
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
  arabicLabel: { color: colors.warning, fontFamily: fonts.displaySemi, fontSize: 15 },
  arabicText: {
    // Letters such as kaf reach past their own width. Without room at the sides the
    // first one on a line is cut and can read as a different letter.
    paddingHorizontal: 12,
    marginHorizontal: -6,
    color: colors.forest,
    fontFamily: fonts.arabic,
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
  sandboxBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.gold,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingVertical: 6,
  },
  sandboxTextWrap: { flex: 1, gap: 2 },
  sandboxTitle: { color: colors.goldInk, fontFamily: fonts.display, fontSize: 16 },
  sandboxCopy: { color: colors.goldInk, fontSize: 14, lineHeight: 19 },
  sandboxExit: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  sandboxExitText: { color: colors.goldInk, fontFamily: fonts.display, fontSize: 16 },
});
