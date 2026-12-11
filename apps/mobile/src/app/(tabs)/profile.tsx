import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  BadgeMedallion,
  Body,
  Card,
  Eyebrow,
  Heading,
  HeroCard,
  Notice,
  SabiloEmblem,
  SandboxBanner,
  Screen,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';
import { computeLearningSummary } from '../../state/milestones';
import type { StartingPoint } from '../../state/storage';

const FOCUS_LABELS: Record<StartingPoint, string> = {
  exploring: 'Exploring & curious',
  new_muslim: 'Newly practicing',
  returning: 'Returning at my own pace',
  ramadan: 'Preparing for Ramadan',
  direct_practice: 'Practice first',
};

export default function ProfileScreen() {
  const { state, effectiveReduceMotion, updatePreferences, reset, textMultiplier } = useGuest();
  const summary = computeLearningSummary(state);

  const confirmReset = () => {
    Alert.alert(
      'Reset local progress?',
      'This clears your starting focus, lesson progress, and rehearsed Practice steps on this device. Reading preferences stay intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset progress',
          style: 'destructive',
          onPress: () => void reset(true),
        },
      ],
    );
  };

  return (
    <Screen>
      {state.preferences.reviewSandboxEnabled ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}

      <HeroCard>
        <View style={styles.heroTop}>
          <SabiloEmblem size={38} />
          <StatusBadge label="Guest mode · On-device only" tone="onDark" />
        </View>
        <Heading onDark>Your learning overview</Heading>
        <Body muted onDark>
          Focus: {state.startingPoint ? FOCUS_LABELS[state.startingPoint] : 'Not chosen yet'} ·
          Tracks reading & rehearsal only, never worship or personal devotion.
        </Body>

        <View style={styles.statGrid}>
          <View style={styles.statTile}>
            <Text style={styles.statNum}>{summary.completedLessons}</Text>
            <Text style={styles.statLabel}>Lessons finished</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statNum}>{summary.rehearsedStepsTotal}</Text>
            <Text style={styles.statLabel}>Steps rehearsed</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statNum}>
              {summary.earnedBadgesCount}/{summary.badges.length}
            </Text>
            <Text style={styles.statLabel}>Badges earned</Text>
          </View>
        </View>
      </HeroCard>

      {/* Collectible Knowledge Badges */}
      <Card>
        <View style={styles.cardTitleRow}>
          <View style={{ gap: 2 }}>
            <Eyebrow>Learning milestones</Eyebrow>
            <Subheading>Knowledge badges</Subheading>
          </View>
          <StatusBadge label="No streaks" tone="active" />
        </View>
        <View style={styles.badgeGrid}>
          {summary.badges.map((badge) => (
            <BadgeMedallion
              key={badge.id}
              title={badge.title}
              progressLabel={badge.progressLabel}
              icon={badge.icon}
              earned={badge.earned}
            />
          ))}
        </View>
      </Card>

      {/* Reading & Accessibility Preferences */}
      <Card>
        <Eyebrow>Comfort & accessibility</Eyebrow>
        <Subheading>Reading preferences</Subheading>

        <PreferenceRow
          title="Larger reading text"
          description="Scales headings, lesson paragraphs, and Arabic excerpts cleanly."
          value={state.preferences.textScale === 'large'}
          textMultiplier={textMultiplier}
          onValueChange={(v) => void updatePreferences({ textScale: v ? 'large' : 'default' })}
        />
        <View style={styles.divider} />
        <PreferenceRow
          title="Show transliteration"
          description="Displays Latin pronunciation alongside Arabic text."
          value={state.preferences.showTransliteration}
          textMultiplier={textMultiplier}
          onValueChange={(v) => void updatePreferences({ showTransliteration: v })}
        />
        <View style={styles.divider} />
        <PreferenceRow
          title="Reduce motion"
          description={
            effectiveReduceMotion
              ? 'Reduced motion is active (system or in-app setting).'
              : 'Uses calm transitions and spring press feedback.'
          }
          value={state.preferences.reduceMotion}
          textMultiplier={textMultiplier}
          onValueChange={(v) => void updatePreferences({ reduceMotion: v })}
        />
        <View style={styles.divider} />
        <PreferenceRow
          title="Draft Review Sandbox"
          description="Opt-in preview of unreviewed curriculum fixtures (non-authoritative)."
          value={state.preferences.reviewSandboxEnabled}
          textMultiplier={textMultiplier}
          onValueChange={(v) => void updatePreferences({ reviewSandboxEnabled: v })}
        />
      </Card>

      {/* Local Storage & Reset */}
      <Card tone="parchment">
        <Eyebrow>Privacy & device data</Eyebrow>
        <Notice tone="info" title="Stored only on this device">
          Sabilo stores anonymous learning progress locally. It never stores religious identity,
          personal devotion scores, or Ask history.
        </Notice>
        <Action label="Reset local progress" variant="danger" onPress={confirmReset} />
      </Card>
    </Screen>
  );
}

function PreferenceRow({
  title,
  description,
  value,
  textMultiplier,
  onValueChange,
}: {
  title: string;
  description: string;
  value: boolean;
  textMultiplier: number;
  onValueChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.prefRow}>
      <View style={styles.prefText}>
        <Text
          style={[styles.prefTitle, { fontSize: Math.round(16 * textMultiplier) }]}
          maxFontSizeMultiplier={1.4}
        >
          {title}
        </Text>
        <Text
          style={[styles.prefDesc, { fontSize: Math.round(13 * textMultiplier) }]}
          maxFontSizeMultiplier={1.4}
        >
          {description}
        </Text>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.borderStrong, true: colors.forest }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statGrid: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: radii.control,
    padding: spacing.md,
    gap: 2,
  },
  statNum: { color: colors.goldLight, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.mutedOnDark, fontSize: 12, fontWeight: '600' },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  prefRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    minHeight: 52,
  },
  prefText: { flex: 1, gap: 2 },
  prefTitle: { color: colors.ink, fontWeight: '700' },
  prefDesc: { color: colors.muted, lineHeight: 18 },
  divider: { height: 1, backgroundColor: colors.border },
});
