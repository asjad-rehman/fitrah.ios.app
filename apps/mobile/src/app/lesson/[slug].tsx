import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { colors, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  ChoiceCard,
  Eyebrow,
  FeedbackBanner,
  Heading,
  Notice,
  ProgressBar,
  SandboxBanner,
  Screen,
  SourceCitationCard,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const {
    state,
    updatePreferences,
    getLessonProgress,
    recordLessonStep,
    completeLesson,
  } = useGuest();

  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const lesson = slug
    ? mobileContentAdapter.getLessonBySlug(slug, { includeDraftSandbox: sandboxEnabled })
    : undefined;

  const existingProgress = lesson ? getLessonProgress(lesson.id, lesson.version) : undefined;
  const totalPositions = lesson ? lesson.steps.length + 1 : 0; // reading steps + exercise

  const [position, setPosition] = useState<number | 'complete'>(() => {
    if (!lesson) return 0;
    if (existingProgress?.status === 'completed') return 'complete';
    if (existingProgress) return Math.min(existingProgress.currentStepIndex, totalPositions - 1);
    return 0;
  });
  const [selectedOption, setSelectedOption] = useState<string | null>(
    existingProgress?.selectedOptionId ?? null,
  );
  const [submittedOption, setSubmittedOption] = useState<string | null>(null);

  useEffect(() => {
    if (!lesson) return;
    if (existingProgress?.status === 'completed' && position !== 'complete') {
      return;
    }
    if (typeof position === 'number') {
      void recordLessonStep(lesson.id, lesson.version, position, selectedOption ?? undefined);
    }
  }, [lesson?.id, lesson?.version, position]);

  if (!lesson) {
    return (
      <Screen>
        <Heading>Lesson awaiting scholarly review</Heading>
        <Notice tone="review" title="Not published for public guidance">
          This lesson is not yet published. Sabilo excludes unreviewed drafts from public views.
          You can opt into the Draft Review Sandbox to inspect non-authoritative fixtures, or open
          Practice directly.
        </Notice>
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

  return (
    <Screen>
      {lesson.status !== 'published' ? (
        <SandboxBanner
          onExit={() => {
            void updatePreferences({ reviewSandboxEnabled: false });
            router.replace('/');
          }}
        />
      ) : null}

      {position !== 'complete' ? (
        <ProgressBar
          current={position + 1}
          total={totalPositions}
          label={
            position < lesson.steps.length
              ? `Reading step ${position + 1} of ${lesson.steps.length}`
              : 'Comprehension check'
          }
        />
      ) : null}

      {position === 'complete' ? (
        <Card tone="parchment">
          <StatusBadge label="Completed on this device" tone="completed" />
          <Heading>Well done.</Heading>
          <Body>
            You finished “{lesson.title}”. Your completion is saved locally on this device so you
            can pick up cleanly whenever you return.
          </Body>
          {existingProgress?.reviewDueAt ? (
            <Notice tone="success" title="Gentle refresher">
              You can revisit this lesson anytime—we note an optional 7-day refresher without
              streaks or penalties.
            </Notice>
          ) : null}
          <View style={styles.actions}>
            <Action label="Back to Journey" onPress={() => router.replace('/')} />
            <Action
              label="Open Practice"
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
        </Card>
      ) : position < lesson.steps.length ? (
        <>
          <View style={styles.headerBlock}>
            <Eyebrow>
              {lesson.title} · Step {position + 1} of {lesson.steps.length}
            </Eyebrow>
            <Heading>{lesson.steps[position].title}</Heading>
          </View>

          <Card>
            {lesson.steps[position].body.map((paragraph, i) => (
              <Body key={i}>{paragraph}</Body>
            ))}

            {lesson.steps[position].excerpt ? (
              <ArabicPassage
                label={lesson.steps[position].excerpt!.label}
                arabic={lesson.steps[position].excerpt!.arabic}
                transliteration={lesson.steps[position].excerpt!.transliteration}
                translation={lesson.steps[position].excerpt!.translation}
                showTransliteration={state.preferences.showTransliteration}
              />
            ) : null}

            {lesson.steps[position].schoolNote ? (
              <Notice tone="info" title="Scope note">
                {lesson.steps[position].schoolNote}
              </Notice>
            ) : null}
          </Card>

          {sources.length > 0 ? (
            <View style={styles.sourcesBlock}>
              <Text style={styles.sourcesTitle}>Sources & verification</Text>
              {sources.map((src) => (
                <SourceCitationCard key={src.id} source={src} />
              ))}
            </View>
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
                label={
                  position === lesson.steps.length - 1 ? 'Check understanding' : 'Continue'
                }
                onPress={() => setPosition(position + 1)}
              />
            </View>
          </View>
        </>
      ) : exercise ? (
        <>
          <View style={styles.headerBlock}>
            <Eyebrow>Check your understanding</Eyebrow>
            <Subheading>{exercise.prompt}</Subheading>
            <Body muted>This checks the lesson, not your devotion. Try as many times as you like.</Body>
          </View>

          <View style={styles.choiceList} accessibilityRole="radiogroup">
            {exercise.options.map((opt) => {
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
              <Action label="Finish lesson" onPress={() => void handleFinishLesson()} />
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
        </>
      ) : (
        <Notice tone="error" title="Exercise unavailable">
          The comprehension check for this lesson could not be loaded.
        </Notice>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: spacing.sm },
  sourcesBlock: { gap: spacing.sm },
  sourcesTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  navRow: { flexDirection: 'row', gap: spacing.md },
  navHalf: { flex: 1 },
  choiceList: { gap: spacing.md },
  actions: { gap: spacing.sm },
});
