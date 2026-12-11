import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mobileContentAdapter } from '../../content/adapter';
import { GUIDES_FOR_LESSON } from '../../content/guides/hardship';
import type { Lesson, LessonStepItem } from '../../content/schema';
import { CHAPTERS, chapterOf, unitOf } from '../../content/world';
import { Character } from '../../design/characters';
import { haptic } from '../../design/feedback';
import { Meter, SparkReward, StarBurst } from '../../design/game-ui';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  CollapsibleSection,
  Notice,
  SandboxBanner,
  SourceCitationCard,
  type ScreenScrollRef,
} from '../../design/ui';
import { Footer, PlayerFrame, useExercise } from '../../features/player/player';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';
import { sparksFor } from '../../state/milestones';

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { state, updatePreferences } = useGuest();
  const insets = useSafeAreaInsets();
  const lesson = slug
    ? mobileContentAdapter.getLessonBySlug(slug, {
        includeDraftSandbox: state.preferences.reviewSandboxEnabled,
      })
    : undefined;

  if (!lesson) {
    return (
      <View
        style={[styles.missing, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
      >
        <Character name="jamal" mood="thinking" size={150} />
        <Title size={27} header center>
          Lesson awaiting scholarly review
        </Title>
        <Text style={styles.centerText} maxFontSizeMultiplier={1.5}>
          Only lessons a scholar has approved are public. You can look at the unreviewed draft in
          the Sandbox.
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          <Action
            label="Enable Draft Review Sandbox"
            onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
          />
          <Action label="Back to Journey" variant="secondary" onPress={() => router.back()} />
        </View>
      </View>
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
  const { send, hostFor } = useGame();
  const scrollRef = useRef<ScreenScrollRef | null>(null);
  const beats = mobileContentAdapter.getBeats(lesson, {
    includeDraftSandbox: state.preferences.reviewSandboxEnabled,
  });
  const total = beats.length;
  const chapter = chapterOf(lesson.id) ?? CHAPTERS[1]!;
  const saved = getLessonProgress(lesson.id, lesson.version);

  const [position, setPosition] = useState<number | 'complete'>(() => {
    if (saved?.status === 'completed') return 'complete';
    return saved ? Math.min(saved.currentStepIndex, Math.max(0, total - 1)) : 0;
  });
  const [firstFinish, setFirstFinish] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: !effectiveReduceMotion });
  }, [position, effectiveReduceMotion]);

  useEffect(() => {
    if (saved?.status === 'completed' || typeof position !== 'number') return;
    void recordLessonStep(lesson.id, lesson.version, position);
  }, [lesson.id, lesson.version, position]);

  const beat = typeof position === 'number' ? beats[position] : undefined;
  const last = position === total - 1;

  const finish = async () => {
    const first = saved?.status !== 'completed';
    if (first) {
      await completeLesson(lesson.id, lesson.version, total - 1);
      send({ type: 'lesson', lessonId: lesson.id });
    }
    haptic.success();
    setFirstFinish(first);
    setPosition('complete');
    AccessibilityInfo.announceForAccessibility('Lesson completed and saved on this device.');
  };
  const next = () => {
    if (typeof position !== 'number') return;
    if (beat?.type === 'read') send({ type: 'card' });
    if (last) void finish();
    else setPosition(position + 1);
  };

  const exercise = useExercise(
    beat?.type === 'do' ? beat.activity : undefined,
    hostFor(chapter.host),
    last ? 'Complete lesson' : 'Continue',
    next,
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const banner =
    lesson.status !== 'published' ? (
      <SandboxBanner
        onExit={() => {
          void updatePreferences({ reviewSandboxEnabled: false });
          router.replace('/');
        }}
      />
    ) : null;

  if (position === 'complete') {
    return (
      <Complete
        lesson={lesson}
        first={firstFinish}
        banner={banner}
        onReread={() => setPosition(0)}
      />
    );
  }

  return (
    <PlayerFrame
      current={position + 1}
      total={total}
      label={`Step ${position + 1} of ${total}`}
      color={chapter.colors.fill}
      onClose={close}
      banner={banner}
      scrollRef={scrollRef}
      footer={
        exercise?.footer ?? (
          <Footer>
            <View style={styles.row}>
              {position > 0 ? (
                <View style={{ flex: 1 }}>
                  <Action
                    label="Back"
                    variant="secondary"
                    onPress={() => setPosition(position - 1)}
                  />
                </View>
              ) : null}
              <View style={{ flex: 2 }}>
                <Action label={last ? 'Complete lesson' : 'Continue'} onPress={next} />
              </View>
            </View>
          </Footer>
        )
      }
    >
      {exercise?.body ??
        (beat?.type === 'read' ? (
          <ReadCard lesson={lesson} card={lesson.steps[beat.step]!} />
        ) : null)}
      {!beat ? (
        <Notice tone="error" title="This step could not be loaded">
          Close the lesson and open it again.
        </Notice>
      ) : null}
    </PlayerFrame>
  );
}

/** Teaching text stands alone: no character and no animation here. */
function ReadCard({ lesson, card }: { lesson: Lesson; card: LessonStepItem }) {
  const { state, updatePreferences } = useGuest();
  const { send } = useGame();
  const sources = mobileContentAdapter.getSourcesByIds(lesson.sourceIds, {
    includeDraftSandbox: state.preferences.reviewSandboxEnabled,
  });
  return (
    <View style={{ gap: 16 }}>
      <Title size={30} header>
        {card.title}
      </Title>
      {card.body.map((paragraph) => (
        <Body key={paragraph}>{paragraph}</Body>
      ))}
      {card.excerpt ? (
        <View style={{ gap: 8 }}>
          <ArabicPassage
            label={card.excerpt.label}
            arabic={card.excerpt.arabic}
            transliteration={card.excerpt.transliteration}
            translation={card.excerpt.translation}
            showTransliteration={state.preferences.showTransliteration}
          />
          {card.excerpt.transliteration ? (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                void updatePreferences({
                  showTransliteration: !state.preferences.showTransliteration,
                })
              }
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>
                {state.preferences.showTransliteration
                  ? 'Hide transliteration'
                  : 'Show transliteration'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {card.schoolNote ? (
        <Notice tone="info" title="Good to know">
          {card.schoolNote}
        </Notice>
      ) : null}
      {sources.length > 0 ? (
        <CollapsibleSection
          title="Where this comes from"
          subtitle={`${sources.length} source${sources.length === 1 ? '' : 's'}. ${lesson.schoolScope}`}
          onOpen={() => send({ type: 'source' })}
        >
          {sources.map((s) => (
            <SourceCitationCard key={s.id} source={s} />
          ))}
        </CollapsibleSection>
      ) : null}
    </View>
  );
}

function Complete({
  lesson,
  first,
  banner,
  onReread,
}: {
  lesson: Lesson;
  first: boolean;
  banner: React.ReactNode;
  onReread: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { state, getLessonProgress } = useGuest();
  const { game, quests, hostFor } = useGame();
  const chapter = chapterOf(lesson.id) ?? CHAPTERS[1]!;
  const unit = unitOf(lesson.id);
  const unitDone = unit?.lessonIds.every((id) =>
    state.records.some((r) => r.lessonId === id && r.status === 'completed'),
  );
  const chestWaiting = unitDone && unit?.chest && !game.openedChests.includes(unit.id);
  // Back to this lesson's own place. Journey alone would open the first unfinished one.
  const toChapter = () => router.replace({ pathname: '/', params: { chapter: chapter.id } });
  const catalog = mobileContentAdapter.getCatalog({
    includeDraftSandbox: state.preferences.reviewSandboxEnabled,
  });
  const ids = chapter.units.flatMap((u) => u.lessonIds);
  const nextLesson = catalog.lessons.find(
    (l) => ids.includes(l.id) && getLessonProgress(l.id, l.version)?.status !== 'completed',
  );
  const record = getLessonProgress(lesson.id, lesson.version);
  const guides = (GUIDES_FOR_LESSON[lesson.id] ?? []).flatMap(
    (slug) => catalog.guides.find((g) => g.slug === slug) ?? [],
  );

  return (
    <PlayerFrame
      current={1}
      total={1}
      label="Lesson complete"
      color={colors.gold}
      onClose={toChapter}
      banner={banner}
      footer={
        <Footer>
          {chestWaiting ? (
            <Action label="Go to your chest" variant="gold" onPress={toChapter} />
          ) : nextLesson ? (
            <Action
              label="Next lesson"
              onPress={() => router.replace(`/lesson/${nextLesson.slug}`)}
            />
          ) : null}
          <Action label="Back to Journey" variant="secondary" onPress={toChapter} />
        </Footer>
      }
    >
      <View style={[styles.cheer, { paddingTop: Math.max(0, 70 - insets.top) }]}>
        {first ? <StarBurst /> : null}
        <Character name={hostFor(chapter.host)} mood="celebrating" size={170} />
      </View>
      <Title size={32} header center>
        Well done.
      </Title>
      <Text style={styles.centerText} maxFontSizeMultiplier={1.5}>
        {`You finished "${lesson.title}". It is saved on this device.`}
      </Text>
      {first && record ? (
        <SparkReward amount={sparksFor(record)} label="for finishing the lesson" />
      ) : null}
      {unitDone && unit?.mastery ? (
        <View style={[styles.mastery, { backgroundColor: chapter.colors.soft }]}>
          <Title size={19}>{`${unit.title}: done`}</Title>
          <Body>{unit.mastery}</Body>
        </View>
      ) : null}
      {guides.length ? (
        <View style={styles.guides}>
          <Title size={19}>See how it is done</Title>
          {guides.map((g) => (
            <Action
              key={g.id}
              label={g.title}
              variant="secondary"
              onPress={() => router.push(`/practice/${g.slug}`)}
            />
          ))}
        </View>
      ) : null}
      {first ? (
        <View style={{ gap: 14 }}>
          {quests.map((q) => (
            <View key={q.id} style={{ gap: 6 }}>
              <View style={styles.questRow}>
                <Text style={styles.questText} maxFontSizeMultiplier={1.5}>
                  {q.title}
                </Text>
                <Text style={styles.questText} maxFontSizeMultiplier={1.5}>
                  {q.done >= q.target ? `+${q.sparks}` : `${q.done} of ${q.target}`}
                </Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <Meter
                  value={q.done}
                  total={q.target}
                  color={q.done >= q.target ? colors.gold : colors.forest}
                  height={14}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Action label="Re-read from Step 1" variant="text" onPress={onReread} />
    </PlayerFrame>
  );
}

const styles = StyleSheet.create({
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 20,
    backgroundColor: colors.canvas,
  },
  centerText: { color: colors.muted, fontSize: 17, lineHeight: 25, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  toggle: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.forestSoft,
  },
  toggleText: { color: colors.forestDark, fontSize: 15, fontWeight: '700' },
  cheer: { alignItems: 'center' },
  guides: { alignSelf: 'stretch', gap: 10 },
  mastery: { borderRadius: 22, padding: 16, gap: 4 },
  questRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  questText: { color: colors.ink, fontSize: 16, fontWeight: '600' },
});
