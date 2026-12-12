import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CHAPTERS } from '../content/world';
import { ADDITIONS } from '../design/additions';
import { Character } from '../design/characters';
import { Scene } from '../design/scenes';
import { Title } from '../design/text';
import { colors } from '../design/tokens';

const EVERYTHING = Object.keys(ADDITIONS);

/**
 * Development-only sheet: every chapter as Journey draws it (bare) and as the map draws it
 * (with everything finishing a unit adds), so overlaps show up on any phone size.
 */
export default function DevScenes() {
  const [width, setWidth] = useState<number | undefined>(undefined);
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8, padding: 8 }}>
        {[undefined, 375, 320].map((w) => (
          <Pressable
            key={String(w)}
            accessibilityRole="button"
            onPress={() => setWidth(w)}
            style={{
              padding: 10,
              borderRadius: 10,
              backgroundColor: width === w ? colors.forest : colors.surface,
            }}
          >
            <Text style={{ color: width === w ? '#FFFFFF' : colors.ink }}>
              {w ? `${w} wide` : 'This phone'}
            </Text>
          </Pressable>
        ))}
      </View>
      {CHAPTERS.map((chapter) => (
        <View key={chapter.id} style={{ gap: 2, width }}>
          <Scene chapter={chapter} height={238}>
            <View style={{ paddingHorizontal: 20, paddingTop: 14, maxWidth: '86%' }}>
              <Title size={34} header color={chapter.colors.onSky}>
                {chapter.title}
              </Title>
              <Title size={17} color={chapter.colors.onSky}>
                {chapter.place}
              </Title>
            </View>
            <View style={{ position: 'absolute', right: 18, bottom: 22 }}>
              <Character name={chapter.host} size={118} still />
            </View>
          </Scene>
          <Scene chapter={chapter} height={196} built={EVERYTHING}>
            <View style={{ paddingHorizontal: 20, paddingTop: 14, maxWidth: '86%' }}>
              <Title size={29} color={chapter.colors.onSky}>
                {chapter.title}
              </Title>
              <Title size={16} color={chapter.colors.onSky}>
                {chapter.place}
              </Title>
            </View>
            <View style={{ position: 'absolute', right: 20, bottom: 20 }}>
              <Character name={chapter.host} size={84} mood="happy" still />
            </View>
            <View
              style={{
                position: 'absolute',
                left: 16,
                bottom: 14,
                backgroundColor: '#FFFFFF',
                borderRadius: 14,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700' }}>
                0 of 12 lessons lit
              </Text>
            </View>
          </Scene>
        </View>
      ))}
    </ScrollView>
  );
}
