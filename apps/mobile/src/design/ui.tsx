import type { PropsWithChildren, ReactNode } from 'react';
import {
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
import { colors, fonts, radii, spacing } from './tokens';

function useScale() {
  try {
    return useGuest().textMultiplier;
  } catch {
    return 1;
  }
}

export function Screen({
  children,
  keyboardAware = false,
}: PropsWithChildren<{ keyboardAware?: boolean }>) {
  const insets = useSafeAreaInsets();
  const content = (
    <ScrollView
      contentContainerStyle={[styles.screen, { paddingBottom: Math.max(40, insets.bottom + 24) }]}
      keyboardShouldPersistTaps="handled"
      style={styles.canvas}
    >
      {children}
    </ScrollView>
  );

  if (!keyboardAware) return content;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.canvas}
    >
      {content}
    </KeyboardAvoidingView>
  );
}

export function Eyebrow({ children }: PropsWithChildren) {
  const scale = useScale();
  return <Text style={[styles.eyebrow, { fontSize: Math.round(12 * scale) }]}>{children}</Text>;
}

export function Heading({ children }: PropsWithChildren) {
  const scale = useScale();
  return (
    <Text
      accessibilityRole="header"
      style={[
        styles.heading,
        { fontSize: Math.round(28 * scale), lineHeight: Math.round(36 * scale) },
      ]}
    >
      {children}
    </Text>
  );
}

export function Subheading({ children }: PropsWithChildren) {
  const scale = useScale();
  return (
    <Text
      accessibilityRole="header"
      style={[
        styles.subheading,
        { fontSize: Math.round(20 * scale), lineHeight: Math.round(27 * scale) },
      ]}
    >
      {children}
    </Text>
  );
}

export function Body({
  children,
  muted = false,
  bold = false,
}: PropsWithChildren<{ muted?: boolean; bold?: boolean }>) {
  const scale = useScale();
  return (
    <Text
      style={[
        styles.body,
        muted && styles.bodyMuted,
        bold && styles.bodyBold,
        { fontSize: Math.round(16 * scale), lineHeight: Math.round(24 * scale) },
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({
  children,
  tone = 'surface',
  style,
}: PropsWithChildren<{
  tone?: 'surface' | 'parchment' | 'forest';
  style?: StyleProp<ViewStyle>;
}>) {
  return (
    <View
      style={[
        styles.card,
        tone === 'parchment' && styles.cardParchment,
        tone === 'forest' && styles.cardForest,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Action({
  label,
  onPress,
  variant,
  secondary = false,
  disabled = false,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  secondary?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const resolved = variant ?? (secondary ? 'secondary' : 'primary');
  const scale = useScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        resolved === 'primary' && styles.actionPrimary,
        resolved === 'secondary' && styles.actionSecondary,
        resolved === 'text' && styles.actionTextBtn,
        resolved === 'danger' && styles.actionDanger,
        disabled && styles.actionDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.actionLabel,
          { fontSize: Math.round(16 * scale) },
          resolved === 'primary' && styles.actionPrimaryText,
          resolved === 'secondary' && styles.actionSecondaryText,
          resolved === 'text' && styles.actionTextLabel,
          resolved === 'danger' && styles.actionDangerText,
          disabled && styles.actionDisabledText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusBadge({
  label,
  tone = 'pending',
}: {
  label: string;
  tone?: 'pending' | 'sandbox' | 'published' | 'completed' | 'in_progress';
}) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'pending' && styles.badgePending,
        tone === 'sandbox' && styles.badgeSandbox,
        tone === 'published' && styles.badgeSuccess,
        tone === 'completed' && styles.badgeSuccess,
        tone === 'in_progress' && styles.badgeForest,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          (tone === 'pending' || tone === 'sandbox') && styles.badgeTextWarning,
          (tone === 'published' || tone === 'completed') && styles.badgeTextSuccess,
          tone === 'in_progress' && styles.badgeTextForest,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function Notice({
  title,
  children,
  tone = 'info',
  action,
}: {
  title: string;
  children: ReactNode;
  tone?: 'info' | 'review' | 'sandbox' | 'error' | 'success';
  action?: ReactNode;
}) {
  const scale = useScale();
  const tagText =
    tone === 'review'
      ? 'REVIEW GATE'
      : tone === 'sandbox'
        ? 'DRAFT SANDBOX'
        : tone === 'error'
          ? 'UNAVAILABLE'
          : tone === 'success'
            ? 'SAVED'
            : 'NOTE';

  return (
    <View
      accessibilityRole="summary"
      accessibilityLiveRegion={tone === 'error' || tone === 'success' ? 'polite' : 'none'}
      style={[
        styles.notice,
        tone === 'review' && styles.noticeReview,
        tone === 'sandbox' && styles.noticeSandbox,
        tone === 'error' && styles.noticeError,
        tone === 'success' && styles.noticeSuccess,
      ]}
    >
      <Text
        style={[
          styles.noticeTag,
          tone === 'error' && styles.noticeTagError,
          tone === 'success' && styles.noticeTagSuccess,
        ]}
      >
        {tagText}
      </Text>
      <Text style={[styles.noticeTitle, { fontSize: Math.round(16 * scale) }]}>{title}</Text>
      <Text
        style={[
          styles.noticeBody,
          { fontSize: Math.round(15 * scale), lineHeight: Math.round(22 * scale) },
        ]}
      >
        {children}
      </Text>
      {action ? <View style={styles.noticeAction}>{action}</View> : null}
    </View>
  );
}

export function SandboxBanner({ onExit }: { onExit?: () => void }) {
  return (
    <View style={styles.sandboxBar} accessibilityRole="summary">
      <View style={styles.sandboxBarCopy}>
        <Text style={styles.sandboxBarTitle}>Draft Review Sandbox (non-authoritative)</Text>
        <Text style={styles.sandboxBarBody}>
          Unreviewed fixtures shown for testing only. Not approved religious instruction.
        </Text>
      </View>
      {onExit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exit Draft Review Sandbox"
          onPress={onExit}
          style={({ pressed }) => [styles.sandboxExitBtn, pressed && styles.pressed]}
        >
          <Text style={styles.sandboxExitText}>Exit</Text>
        </Pressable>
      ) : null}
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
  const safeTotal = Math.max(1, total);
  const ratio = Math.min(1, Math.max(0, current / safeTotal));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: safeTotal, now: Math.min(current, safeTotal) }}
      style={styles.progressWrap}
    >
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel}>{label}</Text>
        <Text style={styles.progressCount}>
          {Math.min(current, safeTotal)} / {safeTotal}
        </Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>
    </View>
  );
}

export function ChoiceCard({
  label,
  hint,
  selected,
  state = 'idle',
  disabled = false,
  onSelect,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  state?: 'idle' | 'selected' | 'correct' | 'incorrect';
  disabled?: boolean;
  onSelect: () => void;
}) {
  const scale = useScale();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        state === 'correct' && styles.choiceCorrect,
        state === 'incorrect' && styles.choiceIncorrect,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.choiceDotOuter,
          selected && styles.choiceDotOuterSelected,
          state === 'correct' && styles.choiceDotCorrect,
          state === 'incorrect' && styles.choiceDotIncorrect,
        ]}
      >
        {selected ? <View style={styles.choiceDotInner} /> : null}
      </View>
      <View style={styles.choiceTextWrap}>
        <Text
          style={[
            styles.choiceLabel,
            { fontSize: Math.round(16 * scale), lineHeight: Math.round(23 * scale) },
          ]}
        >
          {label}
        </Text>
        {hint ? (
          <Text style={[styles.choiceHint, { fontSize: Math.round(14 * scale) }]}>{hint}</Text>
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
  const scale = useScale();
  const isCorrect = result === 'correct';
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.feedback, isCorrect ? styles.feedbackCorrect : styles.feedbackIncorrect]}
    >
      <Text
        style={[
          styles.feedbackHeading,
          isCorrect ? styles.feedbackHeadingCorrect : styles.feedbackHeadingIncorrect,
        ]}
      >
        {isCorrect ? 'Well understood' : 'Let us take another look'}
      </Text>
      <Text
        style={[
          styles.feedbackBody,
          { fontSize: Math.round(15 * scale), lineHeight: Math.round(22 * scale) },
        ]}
      >
        {message}
      </Text>
      {isCorrect && takeaway ? (
        <Text
          style={[
            styles.feedbackTakeaway,
            { fontSize: Math.round(14 * scale), lineHeight: Math.round(21 * scale) },
          ]}
        >
          Key takeaway: {takeaway}
        </Text>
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
  const scale = useScale();
  return (
    <View style={styles.arabicBox} accessible>
      {label ? <Text style={styles.arabicLabel}>{label}</Text> : null}
      <Text
        accessibilityLanguage="ar"
        style={[
          styles.arabicText,
          { fontSize: Math.round(26 * scale), lineHeight: Math.round(44 * scale) },
        ]}
      >
        {arabic}
      </Text>
      {showTransliteration && transliteration ? (
        <Text style={[styles.transliteration, { fontSize: Math.round(15 * scale) }]}>
          {transliteration}
        </Text>
      ) : null}
      <Text
        style={[
          styles.translation,
          { fontSize: Math.round(15 * scale), lineHeight: Math.round(22 * scale) },
        ]}
      >
        {translation}
      </Text>
    </View>
  );
}

export function SourceCitationCard({ source }: { source: SourceRecord }) {
  const isVerified = source.verificationStatus === 'verified';
  return (
    <View style={styles.citation}>
      <View style={styles.citationHeader}>
        <Text style={styles.citationWork}>{source.work}</Text>
        <StatusBadge
          label={isVerified ? 'Verified source' : 'Pending verification'}
          tone={isVerified ? 'published' : 'pending'}
        />
      </View>
      <Text style={styles.citationMeta}>{source.locator}</Text>
      {source.translationAttribution ? (
        <Text style={styles.citationMeta}>Translation: {source.translationAttribution}</Text>
      ) : null}
      <Text style={styles.citationMeta}>License: {source.license}</Text>
    </View>
  );
}

/** Crisp geometric tab marker — no emoji, no external icon font dependency. */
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
    <View style={[styles.glyphFrame, focused && styles.glyphFrameFocused]}>
      {kind === 'journey' && (
        <View
          style={[
            styles.glyphDiamond,
            { borderColor: color, backgroundColor: focused ? color : 'transparent' },
          ]}
        />
      )}
      {kind === 'practice' && (
        <View style={[styles.glyphSquare, { borderColor: color }]}>
          <View style={[styles.glyphInnerLine, { backgroundColor: color }]} />
        </View>
      )}
      {kind === 'ask' && (
        <View style={[styles.glyphCircle, { borderColor: color }]}>
          <View style={[styles.glyphDot, { backgroundColor: color }]} />
        </View>
      )}
      {kind === 'profile' && (
        <View style={styles.glyphProfile}>
          <View style={[styles.glyphHead, { borderColor: color }]} />
          <View style={[styles.glyphShoulders, { borderColor: color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: colors.canvas },
  screen: { flexGrow: 1, gap: spacing.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  eyebrow: {
    color: colors.warning,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  heading: { color: colors.forest, fontFamily: fonts.display, fontWeight: '600' },
  subheading: { color: colors.forest, fontFamily: fonts.display, fontWeight: '600' },
  body: { color: colors.ink, fontFamily: fonts.body },
  bodyMuted: { color: colors.muted },
  bodyBold: { fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.xl,
  },
  cardParchment: { backgroundColor: colors.parchment },
  cardForest: { backgroundColor: colors.forest, borderColor: colors.forest },
  action: {
    alignItems: 'center',
    borderRadius: radii.control,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  actionPrimary: { backgroundColor: colors.forest },
  actionSecondary: { backgroundColor: colors.surface, borderColor: colors.forest, borderWidth: 1 },
  actionTextBtn: { backgroundColor: 'transparent', paddingHorizontal: 8 },
  actionDanger: { backgroundColor: colors.errorSoft, borderColor: colors.error, borderWidth: 1 },
  actionDisabled: { backgroundColor: colors.parchment, borderColor: colors.border, borderWidth: 1 },
  actionLabel: { fontWeight: '700', textAlign: 'center' },
  actionPrimaryText: { color: colors.surface },
  actionSecondaryText: { color: colors.forest },
  actionTextLabel: { color: colors.forest },
  actionDangerText: { color: colors.error },
  actionDisabledText: { color: colors.muted },
  pressed: { opacity: 0.78 },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgePending: { backgroundColor: colors.warningSoft, borderColor: colors.gold },
  badgeSandbox: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  badgeSuccess: { backgroundColor: colors.successSoft, borderColor: colors.success },
  badgeForest: { backgroundColor: colors.forestSoft, borderColor: colors.forest },
  badgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  badgeTextWarning: { color: colors.warning },
  badgeTextSuccess: { color: colors.success },
  badgeTextForest: { color: colors.forest },
  notice: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderLeftColor: colors.forest,
    borderLeftWidth: 4,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 6,
    padding: spacing.lg,
  },
  noticeReview: { backgroundColor: colors.forestSoft, borderLeftColor: colors.forest },
  noticeSandbox: { backgroundColor: colors.warningSoft, borderLeftColor: colors.gold },
  noticeError: { backgroundColor: colors.errorSoft, borderLeftColor: colors.error },
  noticeSuccess: { backgroundColor: colors.successSoft, borderLeftColor: colors.success },
  noticeTag: { color: colors.forest, fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
  noticeTagError: { color: colors.error },
  noticeTagSuccess: { color: colors.success },
  noticeTitle: { color: colors.ink, fontWeight: '700' },
  noticeBody: { color: colors.ink },
  noticeAction: { marginTop: spacing.sm },
  sandboxBar: {
    alignItems: 'center',
    backgroundColor: colors.warningSoft,
    borderColor: colors.gold,
    borderRadius: radii.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  sandboxBarCopy: { flex: 1, gap: 2 },
  sandboxBarTitle: { color: colors.warning, fontSize: 13, fontWeight: '700' },
  sandboxBarBody: { color: colors.ink, fontSize: 12, lineHeight: 17 },
  sandboxExitBtn: {
    backgroundColor: colors.surface,
    borderColor: colors.warning,
    borderRadius: radii.control,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 12,
  },
  sandboxExitText: { color: colors.warning, fontSize: 13, fontWeight: '700' },
  progressWrap: { gap: 6 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  progressCount: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  progressTrack: {
    backgroundColor: colors.border,
    borderRadius: radii.pill,
    height: 8,
    overflow: 'hidden',
  },
  progressFill: { backgroundColor: colors.forest, borderRadius: radii.pill, height: 8 },
  choice: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 52,
    padding: spacing.lg,
  },
  choiceSelected: { backgroundColor: colors.forestSoft, borderColor: colors.forest },
  choiceCorrect: { backgroundColor: colors.successSoft, borderColor: colors.success },
  choiceIncorrect: { backgroundColor: colors.errorSoft, borderColor: colors.error },
  choiceDotOuter: {
    alignItems: 'center',
    borderColor: colors.muted,
    borderRadius: 11,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    marginTop: 2,
    width: 22,
  },
  choiceDotOuterSelected: { borderColor: colors.forest },
  choiceDotCorrect: { borderColor: colors.success },
  choiceDotIncorrect: { borderColor: colors.error },
  choiceDotInner: { backgroundColor: colors.forest, borderRadius: 5, height: 10, width: 10 },
  choiceTextWrap: { flex: 1, gap: 4 },
  choiceLabel: { color: colors.ink, fontWeight: '600' },
  choiceHint: { color: colors.muted },
  feedback: {
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 6,
    padding: spacing.lg,
  },
  feedbackCorrect: { backgroundColor: colors.successSoft, borderColor: colors.success },
  feedbackIncorrect: { backgroundColor: colors.warningSoft, borderColor: colors.gold },
  feedbackHeading: { fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  feedbackHeadingCorrect: { color: colors.success },
  feedbackHeadingIncorrect: { color: colors.warning },
  feedbackBody: { color: colors.ink },
  feedbackTakeaway: { color: colors.forest, fontWeight: '600', marginTop: 4 },
  arabicBox: {
    backgroundColor: colors.parchment,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  arabicLabel: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  arabicText: {
    color: colors.forest,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  transliteration: { color: colors.forest, fontStyle: 'italic', fontWeight: '600' },
  translation: { color: colors.ink },
  citation: {
    backgroundColor: colors.canvas,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 6,
    padding: spacing.md,
  },
  citationHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  citationWork: { color: colors.forest, flexShrink: 1, fontSize: 14, fontWeight: '700' },
  citationMeta: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  glyphFrame: {
    alignItems: 'center',
    borderRadius: 10,
    height: 24,
    justifyContent: 'center',
    width: 28,
  },
  glyphFrameFocused: { backgroundColor: colors.forestSoft },
  glyphDiamond: { borderWidth: 2, height: 11, transform: [{ rotate: '45deg' }], width: 11 },
  glyphSquare: {
    alignItems: 'center',
    borderRadius: 3,
    borderWidth: 2,
    height: 15,
    justifyContent: 'center',
    width: 13,
  },
  glyphInnerLine: { height: 2, width: 6 },
  glyphCircle: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    height: 16,
    justifyContent: 'center',
    width: 16,
  },
  glyphDot: { borderRadius: 2, height: 4, width: 4 },
  glyphProfile: { alignItems: 'center', gap: 2 },
  glyphHead: { borderRadius: 4, borderWidth: 2, height: 7, width: 7 },
  glyphShoulders: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 0,
    height: 6,
    width: 13,
  },
});
