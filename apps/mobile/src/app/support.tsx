import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Character } from '../design/characters';
import { haptic } from '../design/feedback';
import { Bubble } from '../design/game-ui';
import { Title } from '../design/text';
import { colors } from '../design/tokens';
import { Action } from '../design/ui';

const COSTS = [
  {
    title: 'Scholars',
    text: 'Qualified people to check every lesson before it is published.',
    fill: colors.plum,
  },
  {
    title: 'Arabic and translation',
    text: 'Careful editing, and permission to use the right texts.',
    fill: colors.teal,
  },
  {
    title: 'Keeping it running',
    text: 'App stores, servers and fixing what breaks.',
    fill: colors.clay,
  },
];
const AMOUNTS = ['5', '10', '25', '50'];

/**
 * Takes no money and collects nothing. Payments stay off until the founder has named
 * the organisation, its accounts and the provider. Giving must never earn rewards.
 */
export default function SupportScreen() {
  const [monthly, setMonthly] = useState(false);
  const [amount, setAmount] = useState<string | null>(null);

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={styles.page}>
      <View style={styles.host}>
        <Character name="jamal" size={122} />
        <Bubble>
          <Title size={20} header>
            Sabilo is free. A gift would help it stay that way.
          </Title>
        </Bubble>
      </View>

      <View style={{ gap: 16 }}>
        <Title size={24} header>
          What a gift would pay for
        </Title>
        {COSTS.map((c) => (
          <View key={c.title} style={[styles.cost, { borderColor: c.fill }]}>
            <Title size={19}>{c.title}</Title>
            <Text style={styles.body} maxFontSizeMultiplier={1.5}>
              {c.text}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 14 }}>
        <Title size={24} header>
          How it will look
        </Title>
        <View style={styles.row} accessibilityRole="radiogroup">
          {[false, true].map((m) => (
            <Pick
              key={String(m)}
              label={m ? 'Every month' : 'Once'}
              on={monthly === m}
              onPress={() => setMonthly(m)}
            />
          ))}
        </View>
        <View style={styles.row} accessibilityRole="radiogroup">
          {AMOUNTS.map((a) => (
            <Pick key={a} label={a} on={amount === a} onPress={() => setAmount(a)} />
          ))}
        </View>
        <Text style={styles.small} maxFontSizeMultiplier={1.5}>
          Example amounts. The currency is not decided yet.
        </Text>
        <Action label="Donations are not open yet" disabled onPress={() => {}} />
      </View>

      <View style={{ gap: 12 }}>
        <Title size={24} header>
          Before we open
        </Title>
        <Text style={styles.body} maxFontSizeMultiplier={1.5}>
          You will be able to see who receives the money, how it is spent, and how to stop a monthly
          gift.
        </Text>
        <Text style={styles.body} maxFontSizeMultiplier={1.5}>
          This will not be for zakat. Zakat has its own rules about who may receive it, so please
          give it through someone qualified to handle it.
        </Text>
        <Text style={styles.body} maxFontSizeMultiplier={1.5}>
          Giving will never earn sparks, badges or outfits, and we will never ask in the middle of a
          lesson.
        </Text>
      </View>
    </ScrollView>
  );
}

function Pick({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={[
        styles.pick,
        on && { backgroundColor: colors.forestSoft, borderColor: colors.forest },
      ]}
    >
      <Title size={19} center>
        {label}
      </Title>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 32 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cost: { borderLeftWidth: 7, paddingLeft: 14, gap: 2 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  small: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  row: { flexDirection: 'row', gap: 10 },
  pick: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
