import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter, PLANNED_PRACTICE_PATHWAYS } from '../../content/adapter';
import { colors, fonts, radii, shadows, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Heading,
  HeroCard,
  Notice,
  PathIcon,
  ProgressBar,
  SandboxBanner,
  Screen,
  StatusBadge,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

const PATHWAY_THEME = {
  wudu: {
    icon: 'droplet' as const,
    bg: colors.tealSoft,
    border: colors.tealBorder,
    ink: colors.teal,
    chip: 'Purification · Direct access',
  },
  salah: {
    icon: 'arch' as const,
    bg: colors.forestSoft,
    border: colors.forestBorder,
    ink: colors.forest,
    chip: 'Prayer · Direct access',
  },
  ramadan: {
    icon: 'crescent' as const,
    bg: colors.plumSoft,
    border: colors.plumBorder,
    ink: colors.plum,
    chip: 'First Ramadan · Direct access',
  },
} as const;

export default function PracticeScreen() {
  const { state, updatePreferences, textMultiplier } = useGuest();
  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const publishedCounts = mobileContentAdapter.getPublishedCount();

  return (
    <Screen>
      {sandboxEnabled ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}

      <HeroCard tone="teal">
        <StatusBadge label="No prerequisites required" tone="onDark" />
        <Heading onDark>Calm, step-by-step practice.</Heading>
        <Body muted onDark>
          Rehearse Wudu, a two-rakah prayer, or prepare for your first Ramadan whenever you are
          ready.
        </Body>
      </HeroCard>

      {!sandboxEnabled && publishedCounts.guides === 0 ? (
        <Notice tone="review" title="Practice guides pending scholarly review">
          0 practice guides are published yet. You can inspect unreviewed fixtures in the opt-in
          Draft Review Sandbox — never presented as authoritative religious rulings.
        </Notice>
      ) : null}

      <View style={styles.list}>
        {PLANNED_PRACTICE_PATHWAYS.map((pathway) => {
          const theme = PATHWAY_THEME[pathway.category];
          const guide = mobileContentAdapter.getGuideBySlug(pathway.slug, {
            includeDraftSandbox: sandboxEnabled,
          });
          const rehearsedCount = guide ? (state.rehearsedGuideSteps[guide.id]?.length ?? 0) : 0;
          const totalSteps = guide ? guide.steps.length : pathway.sectionCount;
          const reviewStatus = !guide
            ? 'Pending scholarly review'
            : guide.status !== 'published'
              ? 'Draft sandbox fixture'
              : null;
          // This label replaces everything inside the card for screen readers, so it
          // has to carry the review status and progress as well as the title.
          const cardLabel = [
            `Open ${pathway.title}`,
            reviewStatus,
            guide
              ? `${rehearsedCount} of ${totalSteps} steps rehearsed`
              : `${totalSteps} planned steps`,
            pathway.summary,
          ]
            .filter(Boolean)
            .join('. ');

          return (
            <Pressable
              key={pathway.slug}
              accessibilityRole="button"
              accessibilityLabel={cardLabel}
              onPress={() => router.push(`/practice/${pathway.slug}`)}
              style={({ pressed }) => [
                styles.pathwayCard,
                { borderColor: theme.border },
                shadows.card,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.pathwayTop}>
                <PathIcon kind={theme.icon} color={theme.ink} bg={theme.bg} size={46} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.pathwayChip, { color: theme.ink }]}>{theme.chip}</Text>
                  <Text
                    style={[styles.pathwayTitle, { fontSize: Math.round(18 * textMultiplier) }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {pathway.title}
                  </Text>
                </View>
                <Text style={styles.chevron} accessibilityElementsHidden>
                  ›
                </Text>
              </View>

              <Body muted>{pathway.summary}</Body>

              {guide ? (
                <View style={styles.pathwayFooter}>
                  <ProgressBar
                    current={rehearsedCount}
                    total={totalSteps}
                    label={
                      guide.status === 'published'
                        ? 'Steps rehearsed'
                        : 'Sandbox rehearsal progress'
                    }
                  />
                  {reviewStatus ? <StatusBadge label={reviewStatus} tone="review" /> : null}
                </View>
              ) : (
                <View style={styles.pendingRow}>
                  {reviewStatus ? <StatusBadge label={reviewStatus} tone="review" /> : null}
                  <Text style={styles.stepHint}>{pathway.sectionCount} planned steps</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {!sandboxEnabled && publishedCounts.guides === 0 ? (
        <Action
          label="Preview guides in Draft Review Sandbox"
          variant="secondary"
          onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  pathwayCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    padding: spacing.lg,
    gap: spacing.md,
  },
  pathwayTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pathwayChip: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
  pathwayTitle: { color: colors.ink, fontFamily: fonts.display, fontWeight: '700' },
  chevron: { color: colors.forest, fontSize: 26, fontWeight: '600' },
  pathwayFooter: { gap: spacing.sm },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepHint: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.9 },
});
