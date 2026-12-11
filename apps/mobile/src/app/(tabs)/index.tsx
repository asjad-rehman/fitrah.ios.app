import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { colors, fonts, radii, spacing, stageAccents } from '../../design/tokens';
import {
  Action,
  BadgeMedallion,
  Body,
  Card,
  Eyebrow,
  Heading,
  HeroCard,
  Notice,
  PathIcon,
  ProgressBar,
  SabiloEmblem,
  SandboxBanner,
  Screen,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';
import { computeLearningSummary, type BadgeIconKind } from '../../state/milestones';
import type { StartingPoint } from '../../state/storage';

const STARTING_OPTIONS: {
  id: StartingPoint;
  title: string;
  description: string;
  icon: BadgeIconKind | 'arch';
  accentBg: string;
  accentInk: string;
}[] = [
  {
    id: 'exploring',
    title: 'Exploring & curious',
    description: 'Start with clear basics and zero assumptions.',
    icon: 'compass',
    accentBg: colors.forestSoft,
    accentInk: colors.forest,
  },
  {
    id: 'new_muslim',
    title: 'Newly practicing',
    description: 'Step-by-step foundations and calm daily prayer.',
    icon: 'star',
    accentBg: colors.goldSoft,
    accentInk: colors.goldDark,
  },
  {
    id: 'returning',
    title: 'Returning at my own pace',
    description: 'Gentle refreshers with no streaks or pressure.',
    icon: 'book',
    accentBg: colors.tealSoft,
    accentInk: colors.teal,
  },
  {
    id: 'ramadan',
    title: 'Preparing for Ramadan',
    description: 'Open the First Ramadan pathway directly.',
    icon: 'crescent',
    accentBg: colors.plumSoft,
    accentInk: colors.plum,
  },
  {
    id: 'direct_practice',
    title: 'Go straight to Practice',
    description: 'Open Wudu and Two-Rakah rehearsal right away.',
    icon: 'droplet',
    accentBg: colors.claySoft,
    accentInk: colors.clay,
  },
];

const STAGE_ICONS: (BadgeIconKind | 'arch')[] = [
  'star',
  'book',
  'droplet',
  'arch',
  'crescent',
  'compass',
];

const STARTING_LABELS: Record<StartingPoint, string> = {
  exploring: 'Exploring & curious',
  new_muslim: 'Newly practicing',
  returning: 'Returning gently',
  ramadan: 'First Ramadan focus',
  direct_practice: 'Practice first',
};

export default function JourneyScreen() {
  const {
    state,
    recoveryNotice,
    dismissRecovery,
    choose,
    updatePreferences,
    getLessonProgress,
    textMultiplier,
  } = useGuest();
  const [expandedStageId, setExpandedStageId] = useState<string | null>('stage-believe');

  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const catalog = mobileContentAdapter.getCatalog({ includeDraftSandbox: sandboxEnabled });
  const publishedCounts = mobileContentAdapter.getPublishedCount();
  const summary = computeLearningSummary(state);

  const nextLesson =
    catalog.lessons.find((l) => {
      const rec = getLessonProgress(l.id, l.version);
      return rec?.status === 'in_progress';
    }) ??
    catalog.lessons.find((l) => getLessonProgress(l.id, l.version)?.status !== 'completed') ??
    catalog.lessons[0];

  const nextLessonProgress = nextLesson
    ? getLessonProgress(nextLesson.id, nextLesson.version)
    : undefined;

  const handleSelectStartingPoint = async (point: StartingPoint) => {
    await choose(point);
    if (point === 'ramadan') {
      router.push('/practice/first-ramadan');
    } else if (point === 'direct_practice') {
      router.navigate('/practice');
    }
  };

  // Welcoming, quick onboarding without account or religious declaration.
  // Distinct keys give onboarding and Journey their own scroll position; a shared
  // one opened Journey part-way down with the Sandbox banner off screen.
  if (!state.startingPoint) {
    return (
      <Screen key="onboarding">
        {recoveryNotice ? (
          <Notice tone="review" title="Saved progress recovered">
            {recoveryNotice}
          </Notice>
        ) : null}

        <HeroCard>
          <View style={styles.heroTopRow}>
            <SabiloEmblem size={44} />
            <StatusBadge label="Guest mode · Local only" tone="onDark" />
          </View>
          <Heading onDark>Learn Islam calmly, one clear step at a time.</Heading>
          <Body muted onDark>
            Pick where you would like to begin. No account, no religious declaration, and no
            streaks.
          </Body>
        </HeroCard>

        <View style={styles.sectionHeader}>
          <Eyebrow>Choose your first step</Eyebrow>
        </View>

        <View style={styles.optionList}>
          {STARTING_OPTIONS.map((opt) => (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              accessibilityLabel={`${opt.title}. ${opt.description}`}
              onPress={() => void handleSelectStartingPoint(opt.id)}
              style={({ pressed }) => [styles.startCard, pressed && styles.pressed]}
            >
              <PathIcon kind={opt.icon} color={opt.accentInk} bg={opt.accentBg} size={44} />
              <View style={styles.startTextWrap}>
                <Text
                  style={[styles.startTitle, { fontSize: Math.round(16 * textMultiplier) }]}
                  maxFontSizeMultiplier={1.4}
                >
                  {opt.title}
                </Text>
                <Text
                  style={[styles.startDesc, { fontSize: Math.round(14 * textMultiplier) }]}
                  maxFontSizeMultiplier={1.4}
                >
                  {opt.description}
                </Text>
              </View>
              <Text style={styles.chevron} accessibilityElementsHidden>
                ›
              </Text>
            </Pressable>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen key="journey">
      {sandboxEnabled ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}

      {recoveryNotice ? (
        <Card tone="parchment">
          <Notice tone="review" title="Saved progress recovered">
            {recoveryNotice}
          </Notice>
          <Action label="Dismiss" variant="secondary" onPress={dismissRecovery} />
        </Card>
      ) : null}

      {/* Hero Wayfinder Card with obvious Next Action */}
      <HeroCard>
        <View style={styles.heroTopRow}>
          <View style={styles.heroBrandRow}>
            <SabiloEmblem size={34} />
            <StatusBadge label={STARTING_LABELS[state.startingPoint]} tone="onDark" />
          </View>
          <View style={styles.heroStatPill}>
            <Text style={styles.heroStatText}>
              {summary.earnedBadgesCount}/{summary.badges.length} badges
            </Text>
          </View>
        </View>

        {nextLesson ? (
          <>
            <View style={{ gap: 4 }}>
              <Eyebrow onDark>
                {nextLessonProgress?.status === 'in_progress'
                  ? `Resume · Step ${nextLessonProgress.currentStepIndex + 1} of ${nextLesson.steps.length + 1}`
                  : nextLessonProgress?.status === 'completed'
                    ? 'Completed · Revisit anytime'
                    : 'Up next on your path'}
              </Eyebrow>
              <Heading onDark>{nextLesson.title}</Heading>
              <Body muted onDark>
                {nextLesson.durationMinutes} min · {nextLesson.steps.length} short steps + 1 gentle
                check
              </Body>
            </View>
            <Action
              variant="onDark"
              label={
                nextLessonProgress?.status === 'in_progress'
                  ? `Continue at Step ${nextLessonProgress.currentStepIndex + 1}`
                  : nextLessonProgress?.status === 'completed'
                    ? 'Review this lesson'
                    : 'Start lesson'
              }
              onPress={() => router.push(`/lesson/${nextLesson.slug}`)}
            />
          </>
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <Eyebrow onDark>Scholarly review active · 0 published lessons</Eyebrow>
              <Heading onDark>Your learning path is ready for reviewed lessons.</Heading>
              <Body muted onDark>
                Sabilo publishes 0 religious lessons until qualified scholars verify every source.
                You can preview unreviewed fixtures in the opt-in Sandbox or open Practice.
              </Body>
            </View>
            <View style={styles.heroActionRow}>
              <View style={{ flex: 1 }}>
                <Action
                  variant="onDark"
                  label="Preview Sandbox"
                  onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Action
                  variant="secondary"
                  label="Open Practice"
                  onPress={() => router.navigate('/practice')}
                />
              </View>
            </View>
          </>
        )}
      </HeroCard>

      {/* Honest Publication Gate strip */}
      {!sandboxEnabled && publishedCounts.lessons === 0 ? (
        <Notice tone="review" title="0 lessons published yet">
          Every Sabilo lesson requires qualified human scholarly approval before public release.
          Planned topics below show the full 6-stage curriculum roadmap.
        </Notice>
      ) : null}

      {/* Compact Learning Progress & Badges Shelf */}
      <Card>
        <ProgressBar
          current={summary.completedLessons}
          total={Math.max(catalog.lessons.length, 1)}
          label={
            sandboxEnabled
              ? 'Sandbox lesson progress (local only)'
              : 'Published lesson progress (local only)'
          }
        />
        <View style={styles.shelfHeader}>
          <Text style={styles.shelfTitle}>Knowledge badges</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="See all knowledge badges"
            onPress={() => router.navigate('/profile')}
            style={styles.shelfLinkTarget}
          >
            <Text style={styles.shelfLink}>See all</Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.badgeScroll}
        >
          {summary.badges.map((badge) => (
            <BadgeMedallion
              key={badge.id}
              title={badge.title}
              progressLabel={badge.progressLabel}
              icon={badge.icon}
              earned={badge.earned}
            />
          ))}
        </ScrollView>
      </Card>

      {/* Visual 6-Stage Winding Path */}
      <View style={styles.sectionHeader}>
        <Eyebrow>Six-stage curriculum path</Eyebrow>
        <Subheading>Explore what is available & planned</Subheading>
      </View>

      <View style={styles.pathContainer}>
        {catalog.stages.map((stage, idx) => {
          const accent = stageAccents[idx % stageAccents.length]!;
          const stageLessons = catalog.lessons.filter((l) => l.stageId === stage.id);
          const isExpanded = expandedStageId === stage.id;
          const hasAvailable = stageLessons.length > 0;
          const isLast = idx === catalog.stages.length - 1;

          return (
            <View key={stage.id} style={styles.pathRow}>
              {/* Left stepping-stone trail */}
              <View style={styles.trailCol}>
                <View
                  style={[
                    styles.stageMedallion,
                    {
                      backgroundColor: hasAvailable ? accent.dot : colors.surfaceMuted,
                      borderColor: hasAvailable ? accent.dot : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stageMedallionNum,
                      { color: hasAvailable ? colors.surface : colors.muted },
                    ]}
                  >
                    {stage.order}
                  </Text>
                </View>
                {!isLast ? <View style={styles.trailLine} /> : null}
              </View>

              {/* Right stage node card */}
              <View style={[styles.stageCard, hasAvailable && { borderColor: accent.border }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  onPress={() => setExpandedStageId(isExpanded ? null : stage.id)}
                  style={styles.stageCardHeader}
                >
                  <PathIcon
                    kind={STAGE_ICONS[idx % STAGE_ICONS.length]!}
                    color={hasAvailable ? accent.ink : colors.muted}
                    bg={hasAvailable ? accent.bg : colors.surfaceMuted}
                    size={38}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.stageTitleRow}>
                      <Text
                        style={[styles.stageTitle, { fontSize: Math.round(17 * textMultiplier) }]}
                        maxFontSizeMultiplier={1.4}
                      >
                        {stage.title}
                      </Text>
                      <StatusBadge
                        label={
                          hasAvailable
                            ? sandboxEnabled
                              ? `${stageLessons.length} sandbox`
                              : `${stageLessons.length} ready`
                            : 'Planned'
                        }
                        tone={hasAvailable ? (sandboxEnabled ? 'review' : 'active') : 'neutral'}
                      />
                    </View>
                    <Text
                      style={[styles.stageSummary, { fontSize: Math.round(13 * textMultiplier) }]}
                      numberOfLines={isExpanded ? 4 : 2}
                    >
                      {stage.summary}
                    </Text>
                  </View>
                </Pressable>

                {isExpanded ? (
                  <View style={styles.stageExpandedBody}>
                    {stageLessons.map((lesson) => {
                      const rec = getLessonProgress(lesson.id, lesson.version);
                      const progressLabel =
                        rec?.status === 'completed'
                          ? 'Completed'
                          : rec?.status === 'in_progress'
                            ? `Resume · Step ${rec.currentStepIndex + 1}`
                            : 'Start';
                      const isDraft = lesson.status !== 'published';
                      return (
                        <Pressable
                          key={lesson.id}
                          accessibilityRole="button"
                          // Replaces the row's contents for screen readers, so it names the status too.
                          accessibilityLabel={`Open lesson ${lesson.title}. ${isDraft ? 'Draft. ' : ''}${progressLabel}`}
                          onPress={() => router.push(`/lesson/${lesson.slug}`)}
                          style={({ pressed }) => [styles.lessonNode, pressed && styles.pressed]}
                        >
                          <View style={{ flex: 1, gap: 4 }}>
                            <View style={styles.lessonNodeBadges}>
                              <StatusBadge
                                label={progressLabel}
                                tone={
                                  rec?.status === 'completed'
                                    ? 'completed'
                                    : rec?.status === 'in_progress'
                                      ? 'active'
                                      : 'neutral'
                                }
                              />
                              {isDraft ? <StatusBadge label="Draft" tone="review" /> : null}
                            </View>
                            <Text style={styles.lessonNodeTitle}>{lesson.title}</Text>
                            <Text style={styles.lessonNodeMeta}>
                              {lesson.durationMinutes} min · {lesson.steps.length} steps + check
                            </Text>
                          </View>
                          <Text style={styles.chevron} accessibilityElementsHidden>
                            ›
                          </Text>
                        </Pressable>
                      );
                    })}

                    {/* Locked-looking planned topics clearly distinguished */}
                    <View style={styles.plannedWrap}>
                      <Text style={styles.plannedHeading}>PLANNED TOPICS · PENDING REVIEW</Text>
                      <View style={styles.plannedChips}>
                        {stage.moduleTitles.map((topic) => (
                          <View key={topic} style={styles.plannedChip}>
                            <PathIcon
                              kind="lock"
                              size={20}
                              color={colors.muted}
                              bg={colors.parchment}
                            />
                            <Text style={styles.plannedChipText}>{topic}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroTopRow: {
    flexWrap: 'wrap',
    rowGap: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroBrandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroStatPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroStatText: { color: colors.inkOnDark, fontSize: 12, fontWeight: '700' },
  heroActionRow: { flexDirection: 'row', gap: spacing.sm },
  sectionHeader: { gap: 2 },
  optionList: { gap: spacing.md },
  startCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderBottomColor: colors.borderStrong,
    borderRadius: radii.card,
    borderWidth: 1,
    borderBottomWidth: 3,
    padding: spacing.md,
    minHeight: 74,
  },
  startTextWrap: { flex: 1, gap: 2 },
  startTitle: { color: colors.ink, fontWeight: '700' },
  startDesc: { color: colors.muted },
  chevron: { color: colors.forest, fontSize: 24, fontWeight: '600', paddingHorizontal: 4 },
  pressed: { opacity: 0.88 },
  shelfHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  shelfTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  shelfLinkTarget: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    // Full-size tap area without pushing the rows around it apart.
    marginVertical: -14,
    minHeight: 48,
    minWidth: 56,
  },
  shelfLink: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  badgeScroll: { gap: spacing.sm, paddingVertical: 2 },
  pathContainer: { gap: 0 },
  pathRow: { flexDirection: 'row', gap: spacing.md },
  trailCol: { alignItems: 'center', width: 32 },
  stageMedallion: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  stageMedallionNum: { fontSize: 13, fontWeight: '800' },
  trailLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.borderStrong,
    marginVertical: 4,
  },
  stageCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  stageCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stageTitle: { color: colors.ink, fontFamily: fonts.display, fontWeight: '700', flex: 1 },
  stageSummary: { color: colors.muted, lineHeight: 19 },
  stageExpandedBody: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  lessonNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderColor: colors.forestBorder,
    borderBottomColor: colors.forest,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: radii.control,
    padding: spacing.md,
  },
  lessonNodeBadges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  lessonNodeTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  lessonNodeMeta: { color: colors.muted, fontSize: 13 },
  plannedWrap: { gap: spacing.sm },
  plannedHeading: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  plannedChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  plannedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 10,
  },
  plannedChipText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
});
