import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import type { Lesson } from '../../content/schema';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  ChoiceCard,
  CollapsibleSection,
  Eyebrow,
  FadeStepView,
  FeedbackBanner,
  Heading,
  HeroCard,
  Notice,
  SabiloEmblem,
  SandboxBanner,
  Screen,
  type ScreenScrollRef,
  SegmentedProgressBar,
  SourceCitationCard,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { state, updatePreferences } = useGuest();
  const lesson = slug
    ? mobileContentAdapter.getLessonBySlug(slug, {
        includeDraftSandbox: state.preferences.reviewSandboxEnabled,
      })
    : undefined;

  if (!lesson) {
    return (
      <Screen>
        <HeroCard>
          <SabiloEmblem size={40} />
          <Heading onDark>Lesson awaiting scholarly review</Heading>
          <Body muted onDark>
            Sabilo excludes unreviewed drafts from public views. You can preview non-authoritative
            fixtures in the opt-in Sandbox or open Practice directly.
          </Body>
        </HeroCard>
        <View style={styles.actions}>
          <Action
            label="Enable Draft Review Sandbox"
            onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
          />
          <Action label="Back to Journey" variant="secondary" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return <LessonPlayer key={`${lesson.id}:${lesson.version}`} lesson={lesson} />;
}

// Separate from LessonScreen so the starting step is read from saved progress at
// the moment the lesson becomes available, not while it was still missing.
function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const {
    state,
    effectiveReduceMotion,
    updatePreferences,
    getLessonProgress,
    recordLessonStep,
    completeLesson,
  } = useGuest();

  const scrollRef = useRef<ScreenScrollRef | null>(null);
  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const existingProgress = getLessonProgress(lesson.id, lesson.version);
  const totalPositions = lesson.steps.length + 1; // reading steps + exercise

  const [position, setPosition] = useState<number | 'complete'>(() => {
    if (existingProgress?.status === 'completed') return 'complete';
    if (existingProgress) return Math.min(existingProgress.currentStepIndex, totalPositions - 1);
    return 0;
  });
  const [selectedOption, setSelectedOption] = useState<string | null>(
    existingProgress?.selectedOptionId ?? null,
  );
  const [submittedOption, setSubmittedOption] = useState<string | null>(null);

  // Scroll to the top whenever the lesson position changes so the new heading
  // and progress bar are always visible at the top of the viewport.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: !effectiveReduceMotion });
  }, [position, effectiveReduceMotion]);

  useEffect(() => {
    if (existingProgress?.status === 'completed' && position !== 'complete') {
      return;
    }
    if (typeof position === 'number') {
      void recordLessonStep(lesson.id, lesson.version, position, selectedOption ?? undefined);
    }
  }, [lesson.id, lesson.version, position]);

  const exercise = lesson.exerciseIds[0]
    ? mobileContentAdapter.getExerciseById(lesson.exerciseIds[0], {
        includeDraftSandbox: sandboxEnabled,
      })
    : undefined;
  const sources = mobileContentAdapter.getSourcesByIds(lesson.sourceIds, {
    includeDraftSandbox: sandboxEnabled,
  });

  const isCorrect = Boolean(exercise && submittedOption === exercise.correctOptionId);
  const submittedOptionObj = exercise?.options.find((o) => o.id === submittedOption);

  const handleSubmitAnswer = () => {
    if (!selectedOption || !exercise) return;
    setSubmittedOption(selectedOption);
    const chosen = exercise.options.find((o) => o.id === selectedOption);
    if (chosen) {
      AccessibilityInfo.announceForAccessibility(
        `${selectedOption === exercise.correctOptionId ? 'Correct.' : 'Try again.'} ${chosen.feedback}`,
      );
    }
    void recordLessonStep(lesson.id, lesson.version, lesson.steps.length, selectedOption);
  };

  const handleFinishLesson = async () => {
    await completeLesson(
      lesson.id,
      lesson.version,
      lesson.steps.length,
      selectedOption ?? undefined,
    );
    setPosition('complete');
    AccessibilityInfo.announceForAccessibility('Lesson completed and saved on this device.');
  };

  const currentStep = typeof position === 'number' ? lesson.steps[position] : undefined;

  return (
    <Screen scrollRef={scrollRef}>
      {lesson.status !== 'published' ? (
        <SandboxBanner
          onExit={() => {
            void updatePreferences({ reviewSandboxEnabled: false });
            router.replace('/');
          }}
        />
      ) : null}

      {position !== 'complete' ? (
        <SegmentedProgressBar
          current={position + 1}
          total={totalPositions}
          label={
            position < lesson.steps.length
              ? `Step ${position + 1} of ${lesson.steps.length} · ${lesson.durationMinutes} min`
              : 'Comprehension check'
          }
        />
      ) : null}

      {position === 'complete' ? (
        <FadeStepView stepKey="complete">
          <HeroCard>
            <View style={styles.celebrationTop}>
              <SabiloEmblem size={56} />
              <StatusBadge label="Lesson Milestone unlocked" tone="onDark" />
            </View>
            <Heading onDark>Well done.</Heading>
            <Body onDark>
              You finished “{lesson.title}” and saved your completion on this device.
            </Body>
            {lesson.status !== 'published' ? (
              <View style={styles.sandboxCompleteNote}>
                <Text style={styles.sandboxCompleteText}>
                  Draft Review Sandbox preview — not yet published religious guidance.
                </Text>
              </View>
            ) : null}
          </HeroCard>

          <Card tone="parchment">
            <Eyebrow>Gentle learning refresher</Eyebrow>
            <Body>
              We note an optional 7-day refresher on this device so you can revisit key ideas at
              your own pace — no streaks, no penalties, and no worship scoring.
            </Body>
          </Card>

          <View style={styles.actions}>
            <Action label="Back to Journey" onPress={() => router.replace('/')} />
            <Action
              label="Try Direct Practice"
              variant="secondary"
              onPress={() => router.navigate('/practice')}
            />
            <Action
              label="Re-read from Step 1"
              variant="text"
              onPress={() => {
                setSubmittedOption(null);
                setPosition(0);
              }}
            />
          </View>
        </FadeStepView>
      ) : currentStep ? (
        <FadeStepView stepKey={`step-${position}`}>
          <View style={styles.headerBlock}>
            <Eyebrow>{lesson.title}</Eyebrow>
            <Heading>{currentStep.title}</Heading>
          </View>

          <Card>
            {currentStep.body.map((paragraph, i) => (
              <Body key={i}>{paragraph}</Body>
            ))}

            {currentStep.excerpt ? (
              <View style={{ gap: spacing.sm }}>
                <ArabicPassage
                  label={currentStep.excerpt.label}
                  arabic={currentStep.excerpt.arabic}
                  transliteration={currentStep.excerpt.transliteration}
                  translation={currentStep.excerpt.translation}
                  showTransliteration={state.preferences.showTransliteration}
                />
                {currentStep.excerpt.transliteration ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      void updatePreferences({
                        showTransliteration: !state.preferences.showTransliteration,
                      })
                    }
                    style={styles.inlineToggle}
                  >
                    <Text style={styles.inlineToggleText}>
                      {state.preferences.showTransliteration
                        ? 'Hide transliteration'
                        : 'Show transliteration'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </Card>

          {currentStep.schoolNote || sources.length > 0 ? (
            <CollapsibleSection
              title="Scope note & sources"
              subtitle={`${sources.length} source record${sources.length === 1 ? '' : 's'} attached`}
            >
              {currentStep.schoolNote ? (
                <Notice tone="info" title="Scope note">
                  {currentStep.schoolNote}
                </Notice>
              ) : null}
              {sources.map((src) => (
                <SourceCitationCard key={src.id} source={src} />
              ))}
            </CollapsibleSection>
          ) : null}

          <View style={styles.navRow}>
            <View style={styles.navHalf}>
              <Action
                label="Back"
                variant="secondary"
                disabled={position === 0}
                onPress={() => setPosition(Math.max(0, position - 1))}
              />
            </View>
            <View style={styles.navHalf}>
              <Action
                label={position === lesson.steps.length - 1 ? 'Quick check' : 'Continue'}
                onPress={() => setPosition(position + 1)}
              />
            </View>
          </View>
        </FadeStepView>
      ) : exercise ? (
        <FadeStepView stepKey="exercise">
          <View style={styles.headerBlock}>
            <Eyebrow>Quick comprehension check</Eyebrow>
            <Subheading>{exercise.prompt}</Subheading>
            <Body muted>
              Checks the reading, never your devotion. Try as many times as you like.
            </Body>
          </View>

          <View style={styles.choiceList} accessibilityRole="radiogroup">
            {exercise.options.map((opt, idx) => {
              const choiceState =
                submittedOption === opt.id
                  ? isCorrect
                    ? 'correct'
                    : 'incorrect'
                  : selectedOption === opt.id
                    ? 'selected'
                    : 'idle';
              return (
                <ChoiceCard
                  key={opt.id}
                  indexLabel={CHOICE_LETTERS[idx] ?? String(idx + 1)}
                  label={opt.label}
                  hint={opt.hint}
                  selected={selectedOption === opt.id}
                  state={choiceState}
                  disabled={isCorrect}
                  onSelect={() => {
                    setSelectedOption(opt.id);
                    if (!isCorrect) setSubmittedOption(null);
                  }}
                />
              );
            })}
          </View>

          {submittedOptionObj ? (
            <FeedbackBanner
              result={isCorrect ? 'correct' : 'incorrect'}
              message={submittedOptionObj.feedback}
              takeaway={exercise.takeaway}
            />
          ) : null}

          <View style={styles.actions}>
            {isCorrect ? (
              <Action
                variant="gold"
                label="Complete lesson"
                onPress={() => void handleFinishLesson()}
              />
            ) : (
              <Action
                label="Check answer"
                disabled={!selectedOption || submittedOption === selectedOption}
                onPress={handleSubmitAnswer}
              />
            )}
            <Action
              label="Back to reading"
              variant="text"
              onPress={() => setPosition(lesson.steps.length - 1)}
            />
          </View>
        </FadeStepView>
      ) : (
        <Notice tone="error" title="Exercise unavailable">
          The comprehension check for this lesson could not be loaded.
        </Notice>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: spacing.xs },
  celebrationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sandboxCompleteNote: {
    backgroundColor: 'rgba(232, 197, 132, 0.16)',
    borderRadius: radii.control,
    padding: spacing.sm,
  },
  sandboxCompleteText: { color: colors.goldLight, fontSize: 13, fontWeight: '600' },
  inlineToggle: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.forestSoft,
  },
  inlineToggleText: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  navRow: { flexDirection: 'row', gap: spacing.md },
  navHalf: { flex: 1 },
  choiceList: { gap: spacing.md },
  actions: { gap: spacing.sm },
});
