import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Svg from 'react-native-svg';
import { colors } from '../design/tokens';
import { SCENES } from '../features/demo/demo';
import type { Wear } from '../features/demo/look';
import { STAGE, type School } from '../features/demo/scene';

const MOMENTS = [0.05, 0.3, 0.55, 0.8];

/**
 * Development-only sheet for checking every guide picture at several moments.
 * Open /dev-guides?g=wudu (or prayer, nw, ill, trip, sock), and add &wear=scarf or
 * &school=maliki (or shafii, hanbali).
 */
export default function DevGuides() {
  const {
    g = 'wudu',
    wear = 'cap',
    school = 'hanafi',
  } = useLocalSearchParams<{ g?: string; wear?: Wear; school?: School }>();
  const width = useWindowDimensions().width;
  if (!__DEV__) return <Redirect href="/" />;
  const w = Math.floor((width - 32) / 3);
  const names = Object.keys(SCENES).filter((n) => n.startsWith(g + '-'));
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 8 }}>
      {names.map((name) => {
        const s = SCENES[name]!;
        return (
          <View key={name} style={{ marginBottom: 10 }}>
            <Text style={{ color: colors.ink, fontWeight: '700' }}>
              {name} (still {s.still})
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[s.still, ...MOMENTS].map((t, i) => (
                <View key={i} style={{ borderWidth: i === 0 ? 2 : 0, borderColor: colors.ink }}>
                  <Svg width={w} height={w * 0.75} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}>
                    {s.back}
                    {s.draw({ t, loop: 0, school, wear })}
                  </Svg>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
