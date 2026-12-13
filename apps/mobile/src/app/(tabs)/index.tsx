import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mobileContentAdapter } from '../../content/adapter';
import { CHAPTERS, chapterById, type Chapter, type Unit } from '../../content/world';
import { Character } from '../../design/characters';
import { haptic } from '../../design/feedback';
import { SparkReward, StarBurst, Stat } from '../../design/game-ui';
import { Chest, MapFold, Spark, Sunrise } from '../../design/icons';
import { Scene } from '../../design/scenes';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { Action, Notice } from '../../design/ui';
import { UnitPath, type PathLesson } from '../../features/journey-path';
import { OUTFITS, chestReady } from '../../state/game';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';
import type { StartingPoint } from '../../state/storage';

const STARTS: {
  id: StartingPoint;
  title: string;
  description: string;
  fill: string;
  soft: string;
}[] = [
  {
    id: 'exploring',
    title: 'Exploring & curious',
    description: 'I want to know what Islam is about.',
    fill: colors.forest,
    soft: colors.forestSoft,
  },
  {
    id: 'new_muslim',
    title: 'Newly practicing',
    description: 'I am new and want the basics.',
    fill: colors.goldEdge,
    soft: colors.goldSoft,
  },
  {
    id: 'returning',
    title: 'Returning at my own pace',
    description: 'I knew this once. Remind me.',
    fill: colors.teal,
    soft: colors.tealSoft,
  },
  {
    id: 'ramadan',
    title: 'Preparing for Ramadan',
    description: 'Take me to the Ramadan guide.',
    fill: colors.plum,
    soft: colors.plumSoft,
  },
  {
    id: 'direct_practice',
    title: 'Go straight to Practice',
    description: 'Show me wudu and prayer.',
    fill: colors.clay,
    soft: colors.claySoft,
  },
];

const FIRST_CHAPTER: Partial<Record<StartingPoint, Chapter['id']>> = {
  new_muslim: 'belief',
  returning: 'obligations',
};

export default function JourneyScreen() {
  const { state } = useGuest();
  return state.startingPoint ? <Journey /> : <Onboarding />;
}

function Onboarding() {
  const insets = useSafeAreaInsets();
  const { choose, recoveryNotice } = useGuest();
  const { guide } = useGame();
  const [page, setPage] = useState<'welcome' | 'path' | 'preview'>('welcome');
  const [point, setPoint] = useState<StartingPoint | null>(null);
  const finishing = useRef(false);

  const finish = async (reviewSandboxEnabled: boolean) => {
    if (!point || finishing.current) return;
    finishing.current = true;
    await choose(point, { reviewSandboxEnabled });
    if (point === 'ramadan') router.push('/practice/first-ramadan');
    else if (point === 'direct_practice') router.navigate('/practice');
  };
  return (
    <ScrollView key={page} style={styles.screen} contentContainerStyle={{ paddingBottom: 32 }}>
      {page === 'welcome' ? (
        <Scene chapter={CHAPTERS[0]!} height={insets.top + 210}>
          <View style={styles.welcomeHost}>
            <Character name={guide} mood="encouraging" size={128} />
          </View>
        </Scene>
      ) : null}
      <View style={[styles.askWrap, page !== 'welcome' && { paddingTop: insets.top + 18 }]}>
        {page === 'welcome' ? (
          <>
            <Title size={32} header center>
              Welcome to Sabilo
            </Title>
            <Text style={styles.askSub} maxFontSizeMultiplier={1.5}>
              Build your understanding of Islam with short lessons and practice guides.
            </Text>
            <Text style={styles.welcomeFact} maxFontSizeMultiplier={1.5}>
              Hanafi practice · Maturidi belief
            </Text>
            <Text style={styles.askSub} maxFontSizeMultiplier={1.5}>
              Start as a guest. Your progress stays on this device. You can change the practice
              school in Settings.
            </Text>
            {recoveryNotice ? (
              <Notice tone="review" title="Saved progress recovered">
                {recoveryNotice}
              </Notice>
            ) : null}
            <Action label="Get started" onPress={() => setPage('path')} />
          </>
        ) : page === 'path' ? (
          <>
            <Title size={28} header center>
              Where would you like to start?
            </Title>
            <Text style={styles.askSub} maxFontSizeMultiplier={1.5}>
              Choose a starting point. You can explore the rest whenever you like.
            </Text>
            {STARTS.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.title}. ${s.description}`}
                onPress={() => {
                  haptic.select();
                  setPoint(s.id);
                  setPage('preview');
                }}
                style={({ pressed }) => [
                  styles.start,
                  {
                    borderColor: s.fill,
                    backgroundColor: s.soft,
                    borderBottomWidth: pressed ? 2 : 6,
                    marginTop: pressed ? 4 : 0,
                  },
                ]}
              >
                <Title size={19}>{s.title}</Title>
                <Text style={styles.startSub} maxFontSizeMultiplier={1.5}>
                  {s.description}
                </Text>
              </Pressable>
            ))}
            <Action label="Back" variant="secondary" onPress={() => setPage('welcome')} />
          </>
        ) : (
          <>
            <Title size={28} header center>
              Ready to begin?
            </Title>
            <Text style={styles.welcomeFact} maxFontSizeMultiplier={1.5}>
              {STARTS.find((start) => start.id === point)?.title}
            </Text>
            <Text style={styles.askSub} maxFontSizeMultiplier={1.5}>
              This beta has draft lessons, practice guides and written answers awaiting scholarly
              review. Choose whether to preview them. You can change this in Settings.
            </Text>
            <Action label="Start with draft previews" onPress={() => void finish(true)} />
            <Action
              label="Continue without previews"
              variant="secondary"
              onPress={() => void finish(false)}
            />
            <Action
              label="Change starting point"
              variant="secondary"
              onPress={() => setPage('path')}
            />
          </>
        )}
      </View>
    </ScrollView>
  );
}

/** The chapter someone asked for, else the first with a lesson left to finish. */
function pickChapter(asked: string | undefined, unfinished: (id: string) => boolean): Chapter {
  return (
    chapterById(asked ?? '') ??
    CHAPTERS.find((c) => c.units.some((u) => u.lessonIds.some(unfinished))) ??
    CHAPTERS[1]!
  );
}

function Journey() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { chapter: asked } = useLocalSearchParams<{ chapter?: string }>();
  const { state, recoveryNotice, dismissRecovery, updatePreferences, getLessonProgress } =
    useGuest();
  const { game, sparks, open, hostFor } = useGame();
  const [opened, setOpened] = useState<Unit | null>(null);

  const sandbox = state.preferences.reviewSandboxEnabled;
  const lessons = useMemo(
    () =>
      new Map(
        mobileContentAdapter
          .getCatalog({ includeDraftSandbox: sandbox })
          .lessons.map((l) => [l.id, l]),
      ),
    [sandbox],
  );
  const recordOf = (id: string) => {
    const lesson = lessons.get(id);
    return lesson ? getLessonProgress(lesson.id, lesson.version) : undefined;
  };
  const unfinished = (id: string) => lessons.has(id) && recordOf(id)?.status !== 'completed';
  const homeChapter =
    state.startingPoint && state.records.length === 0
      ? FIRST_CHAPTER[state.startingPoint]
      : undefined;
  const chapter = pickChapter(asked ?? homeChapter, unfinished);
  const c = chapter.colors;
  const ids = chapter.units.flatMap((u) => u.lessonIds).filter((id) => lessons.has(id));
  const nextId = ids.find((id) => recordOf(id)?.status === 'in_progress') ?? ids.find(unfinished);
  const next = nextId ? lessons.get(nextId) : undefined;
  const nextRecord = nextId ? recordOf(nextId) : undefined;
  const published = mobileContentAdapter.getPublishedCount().lessons;
  const openLesson = (slug: string) => router.push(`/lesson/${slug}`);
  const days = game.days.count;

  const readyChest = chapter.units.find(
    (u) =>
      chestReady(u, state) && !game.openedChests.includes(u.id) && lessons.has(u.lessonIds[0]!),
  );
  const openChestFor = (unit: Unit) => {
    haptic.success();
    open(unit);
    setOpened(unit);
  };

  let bend = 0;
  return (
    <View style={styles.screen}>
      <View style={[styles.hud, { paddingTop: insets.top }]}>
        <Stat
          icon={<Spark size={26} />}
          value={String(sparks)}
          label={`${sparks} sparks. Open quests`}
          onPress={() => router.navigate('/quests')}
        />
        <Stat
          icon={<Sunrise size={27} />}
          value={String(days)}
          label={`${days} learning ${days === 1 ? 'day' : 'days'}. Open quests`}
          onPress={() => router.navigate('/quests')}
        />
        <View style={{ flex: 1 }} />
        <Stat
          icon={<MapFold size={26} />}
          value="Map"
          label="Open the map"
          onPress={() => router.push('/map')}
        />
      </View>

      <ScrollView
        key={chapter.id}
        style={{ backgroundColor: c.soft }}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Scene chapter={chapter} height={238} built={game.openedChests}>
          <View style={styles.place}>
            <Title size={34} header color={c.onSky}>
              {chapter.title}
            </Title>
            <Title size={17} color={c.onSky}>
              {chapter.place}
            </Title>
          </View>
          <View style={styles.host}>
            <Character
              name={hostFor(chapter.host)}
              mood={next ? 'idle' : ids.length > 0 ? 'happy' : 'resting'}
              size={118}
            />
          </View>
        </Scene>

        <View style={styles.panel}>
          {recoveryNotice ? (
            <View style={{ gap: 8 }}>
              <Notice tone="review" title="Saved progress recovered">
                {recoveryNotice}
              </Notice>
              <Action label="Dismiss" variant="secondary" onPress={dismissRecovery} />
            </View>
          ) : null}
          {readyChest ? (
            <View style={styles.chestRow}>
              <Chest size={64} />
              <View style={{ flex: 1, gap: 8 }}>
                <Title size={20}>{`${readyChest.title}: unit done`}</Title>
                <Action
                  label="Open your chest"
                  variant="gold"
                  onPress={() => openChestFor(readyChest)}
                />
              </View>
            </View>
          ) : null}
          {next ? (
            <>
              <Title size={22}>{next.title}</Title>
              {next.status !== 'published' ? (
                <Text style={styles.draftLabel}>Draft lesson · Awaiting scholarly review</Text>
              ) : null}
              <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                {`${next.durationMinutes} minutes. ${next.objective}`}
              </Text>
              <Action
                label={
                  nextRecord?.status === 'in_progress'
                    ? `Continue at Step ${nextRecord.currentStepIndex + 1}`
                    : 'Start lesson'
                }
                onPress={() => openLesson(next.slug)}
              />
            </>
          ) : ids.length > 0 ? (
            <>
              <Title size={22}>You have lit every lesson here</Title>
              <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                Keep them bright with a review round, or pick another place.
              </Text>
              <Action label="Do a review round" onPress={() => router.push('/review')} />
              <Action
                label="Open the map"
                variant="secondary"
                onPress={() => router.push('/map')}
              />
            </>
          ) : sandbox ? (
            <>
              <Title size={22}>Nothing written here yet</Title>
              <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                {chapter.intro} The stops below are planned.
              </Text>
              <Action label="Open the map" onPress={() => router.push('/map')} />
            </>
          ) : (
            <>
              <Title size={22}>{`${published} lessons published`}</Title>
              <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                A lesson is published only after a qualified scholar approves it. Until then you can
                look at unreviewed drafts in the Sandbox.
              </Text>
              <Action
                label="Preview Sandbox"
                onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
              />
              <Action
                label="Open Practice"
                variant="secondary"
                onPress={() => router.navigate('/practice')}
              />
            </>
          )}
        </View>

        {chapter.units.map((unit, i) => {
          const visible = unit.lessonIds.flatMap((id): PathLesson[] => {
            const lesson = lessons.get(id);
            return lesson ? [{ lesson, record: recordOf(id), isNext: id === nextId }] : [];
          });
          const waiting = unit.lessonIds.length > 0 && visible.length === 0;
          const planned = waiting ? ['Awaiting review'] : unit.planned;
          const chest =
            !unit.chest || waiting
              ? 'none'
              : game.openedChests.includes(unit.id)
                ? 'open'
                : chestReady(unit, state)
                  ? 'ready'
                  : 'waiting';
          const start = bend;
          bend += visible.length + planned.length + (chest === 'none' ? 0 : 1);
          return (
            <UnitPath
              key={unit.id}
              unit={unit}
              number={i + 1}
              chapter={chapter}
              lessons={visible}
              plannedTitles={planned}
              start={start}
              width={width}
              chest={chest}
              onLesson={(lesson) => openLesson(lesson.slug)}
              onChest={() => openChestFor(unit)}
            />
          );
        })}
      </ScrollView>
      <ChestReveal unit={opened} onClose={() => setOpened(null)} />
    </View>
  );
}

/** The place as it was, and then with what this unit has added to it. */
function Postcard({ chapter, unit }: { chapter: Chapter; unit: Unit }) {
  const { game } = useGame();
  const { effectiveReduceMotion } = useGuest();
  const shown = useRef(new Animated.Value(effectiveReduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (effectiveReduceMotion) return shown.setValue(1);
    const arrive = Animated.timing(shown, {
      toValue: 1,
      delay: 650,
      duration: 700,
      useNativeDriver: true,
    });
    arrive.start();
    return () => arrive.stop();
  }, [effectiveReduceMotion, shown]);
  const before = game.openedChests.filter((id) => id !== unit.id);
  return (
    <View style={styles.postcard}>
      <Scene chapter={chapter} height={204} built={before} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
        <Scene chapter={chapter} height={204} built={[...before, unit.id]} />
      </Animated.View>
    </View>
  );
}

function ChestReveal({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  const { toggleOutfit, hostFor } = useGame();
  const { effectiveReduceMotion } = useGuest();
  const chapter = CHAPTERS.find((c) => c.units.some((u) => u.id === unit?.id));
  const chest = unit?.chest;
  const outfit = OUTFITS.find((o) => o.id === chest?.outfitId);
  return (
    <Modal
      visible={Boolean(unit)}
      transparent
      animationType={effectiveReduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View style={styles.veil}>
        {unit && chest && chapter ? (
          <ScrollView
            style={styles.revealScroll}
            contentContainerStyle={styles.reveal}
            alwaysBounceVertical={false}
          >
            <View>
              <Postcard chapter={chapter} unit={unit} />
              <View style={styles.revealHost}>
                <StarBurst scale={0.7} />
                <Character
                  name={outfit?.character ?? hostFor(chapter.host)}
                  mood="celebrating"
                  size={118}
                  trim={outfit}
                />
              </View>
            </View>
            <View>
              <Title size={26} header>
                {chest.adds}
              </Title>
              <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                {`New in ${chapter.place.toLowerCase()}, and here to stay.`}
              </Text>
            </View>
            <SparkReward amount={chest.sparks} label={`for finishing ${unit.title}`} />
            {outfit ? (
              <>
                <Text style={styles.panelText} maxFontSizeMultiplier={1.5}>
                  {`Also in the chest: ${outfit.name}.`}
                </Text>
                <Action
                  label="Wear it now"
                  onPress={() => {
                    toggleOutfit(outfit.id);
                    onClose();
                  }}
                />
                <Action label="Keep it for later" variant="text" onPress={onClose} />
              </>
            ) : (
              <Action label="Back to the path" onPress={onClose} />
            )}
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
  },
  place: { paddingHorizontal: 20, paddingTop: 14, maxWidth: '86%' },
  host: { position: 'absolute', right: 18, bottom: 22 },
  welcomeHost: { position: 'absolute', right: 18, bottom: 10 },
  panel: {
    marginTop: -26,
    marginHorizontal: 12,
    gap: 10,
    padding: 18,
    borderRadius: 28,
    backgroundColor: colors.surface,
  },
  chestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderColor: colors.border,
  },
  panelText: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  askWrap: { paddingHorizontal: 16, paddingTop: 22, gap: 12 },
  askSub: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 6,
  },
  welcomeFact: {
    color: colors.forest,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    fontWeight: '600',
  },
  start: {
    minHeight: 68,
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  startSub: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  draftLabel: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  veil: {
    flex: 1,
    backgroundColor: 'rgba(7, 34, 29, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  revealScroll: {
    flexGrow: 0,
    maxHeight: '88%',
    borderRadius: 32,
    backgroundColor: colors.canvas,
  },
  reveal: { padding: 14, paddingBottom: 18, gap: 14 },
  revealHost: { position: 'absolute', right: 10, bottom: -14, alignItems: 'center' },
  postcard: { borderRadius: 22, overflow: 'hidden' },
});
