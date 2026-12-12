import { Redirect } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Character, type CharacterName, type Mood } from '../design/characters';
import { colors } from '../design/tokens';

const CAST: CharacterName[] = ['fanoos', 'jamal', 'mishmish', 'nahla', 'nuqta'];
const MOODS: Mood[] = ['idle', 'happy', 'thinking', 'encouraging', 'celebrating', 'resting'];

/** Development-only sheet for checking every character in every mood. */
export default function DevCast() {
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 10 }}>
      {MOODS.map((mood) => (
        <View key={mood}>
          <Text style={{ color: colors.muted }}>{mood}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {CAST.map((name) => (
              <Character key={name} name={name} mood={mood} size={70} still />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
