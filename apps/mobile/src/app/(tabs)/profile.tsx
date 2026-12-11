import { Alert, StyleSheet, Text } from 'react-native';
import { Action, Body, Card, Heading, Screen } from '../../design/ui';
import { colors } from '../../design/tokens';
import { useGuest } from '../../state/guest-context';

export default function ProfileScreen() {
  const { state, reset } = useGuest();
  return (
    <Screen>
      <Heading>Guest profile</Heading>
      <Body>Your starting point is stored on this device. Account sync is not enabled.</Body>
      <Card>
        <Text style={styles.title}>Current focus</Text>
        <Body>{state.startingPoint ?? 'Not chosen yet'}</Body>
        <Action
          label="Reset starting point"
          secondary
          onPress={() =>
            Alert.alert(
              'Reset starting point?',
              'This clears your saved starting point on this device.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Reset', style: 'destructive', onPress: () => void reset() },
              ],
            )
          }
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.forest, fontSize: 20, fontWeight: '700' },
});
