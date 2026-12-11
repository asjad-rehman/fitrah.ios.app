import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Card,
  Eyebrow,
  Heading,
  Notice,
  ProgressBar,
  SandboxBanner,
  Screen,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest, type StartingPoint } from '../../state/guest-context';

const STARTING_CHOICES: { id: StartingPoint; title: string; description: string }[] = [
  {
    id: 'exploring',
    title: 'Exploring & curious',
    description: 'Start with calm foundations and no assumptions.',
  },
  {
    id: 'new_muslim',
    title: 'Newly practicing',
    description: 'Learn step by step while keeping practical prayer guides close.',
  },
  {
    id: 'returning',
    title: 'Returning at my own pace',
    description: 'Refresh essentials without pressure or streaks.',
  },
  {
    id: 'ramadan',
    title: 'Preparing for Ramadan',
    description: 'Open the First Ramadan pathway directly.',
  },
  {
    id: 'direct_practice',
    title: 'Go straight to Practice',
    description: 'Open Wudu and Two-Rakah prayer rehearsal without prerequisites.',
  },
];

const STARTING_LABELS: Record<StartingPoint, string> = {
  exploring: 'Exploring & curious',
  new_muslim: 'Newly practicing',
  returning: 'Returning at my own pace',
  ramadan: 'Preparing for Ramadan',
  direct_practice: 'Practice first',
};

export default function JourneyScreen() {
  const {
    state,
    ready,
    recoveryNotice,
    dismissRecovery,
    choose,
    updatePreferences,
    getLessonProgress,
  } = useGuest();
  const [expandedStageId, setExpandedStageId] = useState<string>('stage-believe');

  if (!ready) {
    return (
      <Screen>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.forest} accessibilityLabel="Loading Sabilo" />
          <Body muted>Loading your saved progress…</Body>
        </View>
      </Screen>
    );
  }

  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const catalog = mobileContentAdapter.getCatalog({ includeDraftSandbox: sandboxEnabled });
  const publishedCounts = mobileContentAdapter.getPublishedCount();
  const featuredLesson = catalog.lessons[0];
  const featuredProgress = featuredLesson
    ? getLessonProgress(featuredLesson.id, featuredLesson.version)
    : undefined;
  const completedCount = state.records.filter((r) => r.status === 'completed').length;

  const handleSelectStartingPoint = async (point: StartingPoint) => {
    await choose(point);
    if (point === 'ramadan') {
      router.push('/practice/first-ramadan');
    } else if (point === 'direct_practice') {
      router.navigate('/practice');
    }
  };

  return (
    <Screen>
      {recoveryNotice ? (
        <Notice
          tone="info"
          title="Saved progress recovered"
          action={<Action label="Dismiss notice" variant="secondary" onPress={dismissRecovery} />}
        >
          {recoveryNotice}
        </Notice>
      ) : null}

      {sandboxEnabled ? (
        <SandboxBanner
          onExit={() => void updatePreferences({ reviewSandboxEnabled: false })}
        />
      ) : null}

      <View style={styles.intro}>
        <Eyebrow>Sabilo · Your Journey</Eyebrow>
        <Heading>Learn Islam, one step at a time.</Heading>
        <Body muted>
          Calm, structured lessons for anyone exploring, starting fresh, or returning. No account
          or declaration of religion is needed.
        </Body>
      </View>

      {!state.startingPoint ? (
        <Card>
          <Subheading>Where would you like to begin?</Subheading>
          <Body muted>
            Your choice stays on this device and can be changed any time in Profile.
          </Body>
          <View style={styles.choiceList}>
            {STARTING_CHOICES.map((choice) => (
              <View key={choice.id} style={styles.choiceItem}>
                <Action
                  label={choice.title}
                  variant="secondary"
                  accessibilityHint={choice.description}
                  onPress={() => void handleSelectStartingPoint(choice.id)}
                />
                <Text style={styles.choiceDesc}>{choice.description}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <>
          <Card tone="parchment">
            <View style={styles.rowBetween}>
              <Eyebrow>Your next step</Eyebrow>
              <StatusBadge
                label={STARTING_LABELS[state.startingPoint]}
                tone="in_progress"
              />
            </View>

            {featuredLesson ? (
              <>
                <Subheading>{featuredLesson.title}</Subheading>
                <Body muted>{featuredLesson.objective}</Body>
                <View style={styles.metaRow}>
                  <StatusBadge
                    label={
                      featuredProgress?.status === 'completed'
                        ? 'Completed'
                        : featuredProgress
                          ? `Resume · Step ${Math.min(featuredProgress.currentStepIndex + 1, featuredLesson.steps.length + 1)}`
                          : `${featuredLesson.durationMinutes} min · Draft fixture`
                    }
                    tone={
                      featuredProgress?.status === 'completed'
                        ? 'completed'
                        : featuredProgress
                          ? 'in_progress'
                          : 'sandbox'
                    }
                  />
                </View>
                <Action
                  label={
                    featuredProgress?.status === 'completed'
                      ? 'Review lesson'
                      : featuredProgress
                        ? 'Resume lesson'
                        : 'Open draft lesson'
                  }
                  onPress={() => router.push(`/lesson/${featuredLesson.slug}`)}
                />
              </>
            ) : (
              <>
                <Subheading>Religious lessons are awaiting scholarly review</Subheading>
                <Body>
                  Sabilo publishes {publishedCounts.lessons} religious lessons today because every
                  claim, source, and translation requires qualified human approval before appearing
                  as public guidance.
                </Body>
                <View style={styles.buttonStack}>
                  <Action
                    label="Open Practice directly"
                    onPress={() => router.navigate('/practice')}
                  />
                  <Action
                    label="Preview in Draft Review Sandbox"
                    variant="secondary"
                    accessibilityHint="Opt in to inspect non-authoritative draft lesson fixtures"
                    onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
                  />
                </View>
              </>
            )}
          </Card>

          <Card>
            <Subheading>Learning progress on this device</Subheading>
            <ProgressBar
              current={completedCount}
              total={Math.max(1, catalog.lessons.length)}
              label={
                sandboxEnabled
                  ? 'Sandbox lessons completed'
                  : 'Published lessons completed'
              }
            />
            <Body muted>
              Progress tracks learning only—never devotion, streaks, or rankings. Everything stays
              offline on this device.
            </Body>
          </Card>

          <View style={styles.sectionHeader}>
            <Subheading>Six-stage curriculum roadmap</Subheading>
            <Body muted>
              {catalog.stages.length} stages, 36 planned modules. Tap a stage to inspect its topics.
            </Body>
          </View>

          {catalog.stages.map((stage) => {
            const expanded = expandedStageId === stage.id;
            const stageLessons = catalog.lessons.filter((l) => l.stageId === stage.id);
            return (
              <Card key={stage.id} style={styles.stageCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Stage ${stage.order}: ${stage.title}`}
                  accessibilityState={{ expanded }}
                  onPress={() => setExpandedStageId(expanded ? '' : stage.id)}
                  style={styles.stageHeader}
                >
                  <View style={styles.stageHeadingWrap}>
                    <Text style={styles.stageNumber}>STAGE {stage.order}</Text>
                    <Text style={styles.stageTitle}>{stage.title}</Text>
                    <Text style={styles.stageSummary}>{stage.summary}</Text>
                  </View>
                  <Text style={styles.chevron}>{expanded ? 'Hide' : 'View'}</Text>
                </Pressable>

                {expanded ? (
                  <View style={styles.moduleList}>
                    {stageLessons.map((lesson) => {
                      const rec = getLessonProgress(lesson.id, lesson.version);
                      return (
                        <Pressable
                          key={lesson.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${lesson.title}`}
                          onPress={() => router.push(`/lesson/${lesson.slug}`)}
                          style={({ pressed }) => [
                            styles.lessonRow,
                            pressed && styles.pressed,
                          ]}
                        >
                          <View style={styles.lessonRowText}>
                            <Text style={styles.lessonRowTitle}>{lesson.title}</Text>
                            <Text style={styles.lessonRowMeta}>
                              {lesson.durationMinutes} min ·{' '}
                              {rec?.status === 'completed'
                                ? 'Completed'
                                : rec
                                  ? 'In progress'
                                  : 'Draft sandbox fixture'}
                            </Text>
                          </View>
                          <StatusBadge
                            label={rec?.status === 'completed' ? 'Done' : 'Open'}
                            tone={rec?.status === 'completed' ? 'completed' : 'sandbox'}
                          />
                        </Pressable>
                      );
                    })}

                    {stage.moduleTitles.map((title, idx) => (
                      <View key={title} style={styles.plannedRow}>
                        <Text style={styles.plannedIndex}>{idx + 1}.</Text>
                        <Text style={styles.plannedTitle}>{title}</Text>
                        <Text style={styles.plannedTag}>Pending review</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { alignItems: 'center', gap: spacing.md, paddingVertical: 48 },
  intro: { gap: spacing.sm, paddingVertical: spacing.xs },
  rowBetween: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choiceList: { gap: spacing.md, marginTop: spacing.xs },
  choiceItem: { gap: 4 },
  choiceDesc: { color: colors.muted, fontSize: 14, lineHeight: 20, paddingHorizontal: 4 },
  buttonStack: { gap: spacing.sm, marginTop: spacing.xs },
  sectionHeader: { gap: 4, marginTop: spacing.sm },
  stageCard: { padding: spacing.lg },
  stageHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    minHeight: 48,
  },
  stageHeadingWrap: { flex: 1, gap: 4 },
  stageNumber: {
    color: colors.warning,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  stageTitle: { color: colors.forest, fontSize: 20, fontWeight: '700' },
  stageSummary: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  chevron: { color: colors.forest, fontSize: 14, fontWeight: '700', paddingTop: 4 },
  moduleList: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.md,
  },
  lessonRow: {
    alignItems: 'center',
    backgroundColor: colors.forestSoft,
    borderColor: colors.forest,
    borderRadius: radii.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
    minHeight: 56,
    padding: spacing.md,
  },
  lessonRowText: { flex: 1, gap: 2 },
  lessonRowTitle: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  lessonRowMeta: { color: colors.muted, fontSize: 13 },
  plannedRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: 6,
  },
  plannedIndex: { color: colors.muted, fontSize: 13, fontWeight: '600', width: 20 },
  plannedTitle: { color: colors.ink, flex: 1, fontSize: 15 },
  plannedTag: { color: colors.warning, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.78 },
});
