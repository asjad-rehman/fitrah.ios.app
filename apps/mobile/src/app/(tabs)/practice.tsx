import { StyleSheet, Text } from 'react-native';
import { Body, Card, Heading, Screen } from '../../design/ui';
import { colors } from '../../design/tokens';

const guides = [
  {
    title: 'Guided Wudu',
    detail: 'Step-by-step practice guide pending qualified scholarly review.',
  },
  {
    title: 'Two-Rakah Prayer Rehearsal',
    detail: 'Prayer movements and recitation pending qualified scholarly review.',
  },
  {
    title: 'First Ramadan',
    detail: 'Fasting basics and exemptions pending qualified scholarly review.',
  },
];

export default function PracticeScreen() {
  return (
    <Screen>
      <Heading>Practice, directly accessible</Heading>
      <Body>
        These pathways have no lesson prerequisites. Their instructions will appear after qualified
        review.
      </Body>
      {guides.map((guide) => (
        <Card key={guide.title}>
          <Text style={styles.title}>{guide.title}</Text>
          <Body>{guide.detail}</Body>
          <Text style={styles.status}>Pending review</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.forest, fontSize: 20, fontWeight: '700' },
  status: { color: colors.warning, fontSize: 13, fontWeight: '700' },
});
