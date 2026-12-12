import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Character } from '../../design/characters';
import { Bubble, Meter } from '../../design/game-ui';
import { Spark, Sunrise, Tick } from '../../design/icons';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { Action } from '../../design/ui';
import { LEVELS, WEEKLY } from '../../state/game';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';

export default function QuestsScreen() {
  const { state } = useGuest();
  const { game, sparks, level, quests, hostFor } = useGame();
  const finished = state.records.some((r) => r.status === 'completed');
  const left = quests.filter((q) => q.done < q.target).length;
  const days = game.days.count;

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={styles.page}>
      <View style={styles.host}>
        <Character name="nahla" mood={left === 0 ? 'celebrating' : 'happy'} size={104} />
        <Bubble>
          <Title size={19}>
            {left === 0
              ? 'All three done. I checked twice.'
              : `${left} left today. Do them, skip them, swap the order.`}
          </Title>
        </Bubble>
      </View>

      <View style={{ gap: 4 }}>
        {quests.map((q) => {
          const done = q.done >= q.target;
          return (
            <View key={q.id} style={styles.quest}>
              <Character name={hostFor(q.host)} size={58} mood={done ? 'happy' : 'idle'} still />
              <View style={{ flex: 1, gap: 7 }}>
                <Title size={18}>{q.title}</Title>
                <View style={{ flexDirection: 'row' }}>
                  <Meter
                    value={q.done}
                    total={q.target}
                    color={done ? colors.gold : colors.forest}
                    label={`${q.title}, worth ${q.sparks} sparks`}
                  />
                </View>
              </View>
              <View style={[styles.prize, done && { backgroundColor: colors.gold }]}>
                {done ? <Tick size={18} color={colors.goldInk} /> : <Spark size={18} />}
                <Title size={16} color={colors.goldInk}>
                  {String(q.sparks)}
                </Title>
              </View>
            </View>
          );
        })}
      </View>
      <Text style={styles.small} maxFontSizeMultiplier={1.5}>
        New ones tomorrow. Anything you skip simply goes away.
      </Text>

      <View style={styles.week}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Title size={21} color="#FFFFFF">
              {WEEKLY.title}
            </Title>
            <Text
              style={styles.weekText}
              maxFontSizeMultiplier={1.5}
            >{`${WEEKLY.sparks} sparks, any days you like.`}</Text>
          </View>
          <Character name="jamal" size={88} mood="idle" />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Meter
            value={Math.min(WEEKLY.target, game.week.lessons)}
            total={WEEKLY.target}
            color={colors.gold}
            track="rgba(255,255,255,0.28)"
            label={WEEKLY.title}
          />
        </View>
      </View>

      <View style={styles.days} accessible>
        <Sunrise size={54} />
        <View style={{ flex: 1 }}>
          <Title size={24}>{`${days} learning ${days === 1 ? 'day' : 'days'}`}</Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            This only ever goes up. Time away changes nothing.
          </Text>
        </View>
      </View>

      <Action
        label={finished ? 'Start a review round' : 'Finish a lesson to unlock reviews'}
        disabled={!finished}
        onPress={() => router.push('/review')}
      />

      <View style={{ gap: 12 }}>
        <Title size={24} header>{`Level ${level.number}: ${level.name}`}</Title>
        <View style={{ flexDirection: 'row' }}>
          <Meter
            value={Math.round(level.progress * 100)}
            total={100}
            color={colors.gold}
            height={20}
          />
        </View>
        <Text style={styles.small} maxFontSizeMultiplier={1.5}>
          {level.next
            ? `${sparks} sparks. ${level.toNext} more to reach ${level.next}.`
            : `${sparks} sparks. You have walked the whole way.`}
        </Text>
        <View style={styles.trail}>
          {LEVELS.map((l, i) => {
            const reached = i < level.number;
            return (
              <View
                key={l.name}
                style={[
                  styles.stop,
                  reached && {
                    backgroundColor: colors.goldSoft,
                    borderColor: colors.goldEdge,
                    borderStyle: 'solid',
                  },
                ]}
                accessible
                accessibilityLabel={`${l.name}, ${reached ? 'reached' : `at ${l.at} sparks`}`}
              >
                <Title size={15} color={reached ? colors.goldInk : colors.muted}>
                  {l.name}
                </Title>
                <Text style={styles.stopAt} maxFontSizeMultiplier={1.3}>
                  {reached ? 'Reached' : String(l.at)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40, gap: 20 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  prize: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.goldSoft,
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  small: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  week: {
    backgroundColor: colors.clay,
    borderColor: colors.errorDark,
    borderBottomWidth: 6,
    borderRadius: 28,
    padding: 18,
    gap: 12,
  },
  weekText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22 },
  days: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  trail: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stop: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  stopAt: { color: colors.muted, fontSize: 13 },
});
