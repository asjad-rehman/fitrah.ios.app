import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Action, Body, Card, Heading, Screen } from '../../design/ui';
import { colors } from '../../design/tokens';
import { useGuest, type StartingPoint } from '../../state/guest-context';

const choices: { id: StartingPoint; title: string; description: string }[] = [
  {
    id: 'exploring',
    title: 'Exploring & curious',
    description: 'Start with calm foundations and no assumptions.',
  },
  {
    id: 'new_muslim',
    title: 'Newly practicing',
    description: 'Learn step by step while keeping practice close.',
  },
  {
    id: 'returning',
    title: 'Returning at my own pace',
    description: 'Refresh essentials or explore practice.',
  },
  { id: 'ramadan', title: 'Preparing for Ramadan', description: 'See the First Ramadan pathway.' },
  { id: 'practice', title: 'Open Practice', description: 'Go directly to practice guides.' },
];

export default function JourneyScreen() {
  const { state, ready, choose } = useGuest();
  if (!ready)
    return (
      <Screen>
        <ActivityIndicator accessibilityLabel="Loading guest preferences" />
      </Screen>
    );

  const choosePoint = async (point: StartingPoint) => {
    await choose(point);
    if (point === 'ramadan' || point === 'practice') router.navigate('/practice');
  };

  return (
    <Screen>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>SABILO · YOUR JOURNEY</Text>
        <Heading>Learn Islam, one step at a time.</Heading>
        <Body>Explore at your own pace. No account or declaration of religion is needed.</Body>
      </View>

      {!state.startingPoint ? (
        <Card>
          <Text style={styles.cardTitle}>Choose a gentle starting point</Text>
          {choices.map((choice) => (
            <View key={choice.id} style={styles.choice}>
              <Action label={choice.title} onPress={() => void choosePoint(choice.id)} secondary />
              <Body>{choice.description}</Body>
            </View>
          ))}
        </Card>
      ) : (
        <>
          <Card>
            <Text style={styles.cardTitle}>Your next step</Text>
            <Body>Your starting point is saved on this device. You can change it in Profile.</Body>
            <Action label="Open Practice" onPress={() => router.navigate('/practice')} />
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Lessons awaiting review</Text>
            <Body>
              Religious lessons are not published until qualified human review verifies their
              sources and translations. The six-stage journey is being prepared.
            </Body>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 12, paddingVertical: 12 },
  eyebrow: { color: colors.warning, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  cardTitle: { color: colors.forest, fontSize: 21, fontWeight: '700' },
  choice: { gap: 4 },
});
