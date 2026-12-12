import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { shuffled, type Activity } from '../content/activities';
import { mobileContentAdapter } from '../content/adapter';
import { Character } from '../design/characters';
import { StarBurst } from '../design/game-ui';
import { Title } from '../design/text';
import { colors } from '../design/tokens';
import { Action, SandboxBanner } from '../design/ui';
import { Footer, PlayerFrame, useExercise } from '../features/player/player';
import { useGame } from '../state/game-context';
import { useGuest } from '../state/guest-context';

const ROUND = 5;

/** Five exercises from finished lessons, starting with those reviewed longest ago. */
export default function ReviewScreen() {
  const { state, updatePreferences } = useGuest();
  const { game, send } = useGame();
  const sandbox = state.preferences.reviewSandboxEnabled;

  // Fixed when the round opens, so finishing it does not deal a new hand.
  const round = useMemo(() => {
    const options = { includeDraftSandbox: sandbox };
    const done = new Set(
      state.records.filter((r) => r.status === 'completed').map((r) => r.lessonId),
    );
    const lessons = mobileContentAdapter
      .getCatalog(options)
      .lessons.filter((l) => done.has(l.id))
      .sort((a, b) => (game.reviewedOn[a.id] ?? '').localeCompare(game.reviewedOn[b.id] ?? ''));
    const picked: { lessonId: string; activity: Activity }[] = [];
    const decks = lessons.slice(0, 3).map((l) => ({
      id: l.id,
      cards: shuffled(
        mobileContentAdapter
          .getBeats(l, options)
          .flatMap((b) => (b.type === 'do' ? [b.activity] : [])),
        `${l.id}${game.days.count}`,
      ),
    }));
    for (let i = 0; picked.length < ROUND && decks.some((d) => d.cards[i]); i += 1) {
      for (const d of decks)
        if (d.cards[i] && picked.length < ROUND)
          picked.push({ lessonId: d.id, activity: d.cards[i]! });
    }
    return picked;
  }, [sandbox]);

  const [at, setAt] = useState(0);
  const finished = round.length > 0 && at >= round.length;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const exercise = useExercise(
    round[at]?.activity,
    'nahla',
    at === round.length - 1 ? 'Finish round' : 'Continue',
    () => {
      if (at === round.length - 1)
        send({ type: 'review', lessonIds: [...new Set(round.map((r) => r.lessonId))] });
      setAt(at + 1);
    },
  );
  const banner = sandbox ? (
    <SandboxBanner
      onExit={() => {
        void updatePreferences({ reviewSandboxEnabled: false });
        router.replace('/');
      }}
    />
  ) : null;

  return (
    <PlayerFrame
      current={Math.min(at + 1, round.length)}
      total={round.length}
      label={
        round.length
          ? `Question ${Math.min(at + 1, round.length)} of ${round.length}`
          : 'No questions yet'
      }
      color={colors.gold}
      onClose={close}
      banner={banner}
      footer={
        exercise?.footer ?? (
          <Footer>
            <Action
              label={finished ? 'Done' : 'Find a lesson'}
              onPress={() => (finished ? close() : router.replace('/'))}
            />
          </Footer>
        )
      }
    >
      {exercise?.body ?? (
        <View style={styles.end}>
          {finished ? <StarBurst /> : null}
          <Character name="nahla" mood={finished ? 'celebrating' : 'resting'} size={170} />
          <Title size={28} header center>
            {finished ? 'Round finished' : 'Nothing to review yet'}
          </Title>
          <Text style={styles.text} maxFontSizeMultiplier={1.5}>
            {finished
              ? `${round.length} questions, all answered. I counted.`
              : 'Finish a lesson first. Then I will bring its questions back here.'}
          </Text>
        </View>
      )}
    </PlayerFrame>
  );
}

const styles = StyleSheet.create({
  end: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingTop: 60 },
  text: { color: colors.muted, fontSize: 17, lineHeight: 25, textAlign: 'center' },
});
