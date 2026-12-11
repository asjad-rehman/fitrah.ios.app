import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Card,
  Eyebrow,
  Heading,
  Notice,
  Screen,
  Subheading,
} from '../../design/ui';
import { useGuest, type StartingPoint } from '../../state/guest-context';

const FOCUS_LABELS: Record<StartingPoint, string> = {
  exploring: 'Exploring & curious',
  new_muslim: 'Newly practicing',
  returning: 'Returning at my own pace',
  ramadan: 'Preparing for Ramadan',
  direct_practice: 'Practice first',
};

export default function ProfileScreen() {
  const { state, effectiveReduceMotion, updatePreferences, reset } = useGuest();

  const completedLessons = state.records.filter((r) => r.status === 'completed').length;
  const rehearsedSteps = Object.values(state.rehearsedGuideSteps).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  const confirmReset = () => {
    Alert.alert(
      'Reset local progress?',
      'This clears your starting focus, lesson progress, and rehearsed guide steps on this device. Your reading preferences will stay.',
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
      <View style={styles.intro}>
        <Eyebrow>Profile · Local Guest Mode</Eyebrow>
        <Heading>Your preferences</Heading>
        <Body muted>
          Everything here stays on this device. No account is required, and religious identity is
          never collected.
        </Body>
      </View>

      <Notice tone="info" title="Account sync is not enabled">
        Progress is stored locally using versioned on-device storage. Uninstalling the app or
        clearing app data will remove it.
      </Notice>

      <Card>
        <Subheading>Reading & accessibility</Subheading>

        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Larger reading text</Text>
            <Text style={styles.settingHint}>
              Increases text size alongside iOS/Android system font scaling.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Larger reading text"
            value={state.preferences.textScale === 'large'}
            onValueChange={(v) =>
              void updatePreferences({ textScale: v ? 'large' : 'default' })
            }
            trackColor={{ false: colors.border, true: colors.forest }}
            thumbColor={colors.surface}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Show transliteration</Text>
            <Text style={styles.settingHint}>
              Display Latin-letter pronunciation beneath Arabic passages.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Show transliteration"
            value={state.preferences.showTransliteration}
            onValueChange={(v) => void updatePreferences({ showTransliteration: v })}
            trackColor={{ false: colors.border, true: colors.forest }}
            thumbColor={colors.surface}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Reduce motion</Text>
            <Text style={styles.settingHint}>
              {effectiveReduceMotion && !state.preferences.reduceMotion
                ? 'System reduced-motion is currently active.'
                : 'Minimize transitions and motion across the app.'}
            </Text>
          </View>
          <Switch
            accessibilityLabel="Reduce motion"
            value={state.preferences.reduceMotion}
            onValueChange={(v) => void updatePreferences({ reduceMotion: v })}
            trackColor={{ false: colors.border, true: colors.forest }}
            thumbColor={colors.surface}
          />
        </View>
      </Card>

      <Card tone="parchment">
        <Subheading>Draft Review Sandbox</Subheading>
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Inspect unreviewed draft fixtures</Text>
            <Text style={styles.settingHint}>
              Non-authoritative preview mode for testing flows while scholarly review is pending.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Enable Draft Review Sandbox"
            value={state.preferences.reviewSandboxEnabled}
            onValueChange={(v) => void updatePreferences({ reviewSandboxEnabled: v })}
            trackColor={{ false: colors.border, true: colors.gold }}
            thumbColor={colors.surface}
          />
        </View>
      </Card>

      <Card>
        <Subheading>On-device progress</Subheading>
        <Body>
          Starting focus:{' '}
          <Text style={styles.boldValue}>
            {state.startingPoint ? FOCUS_LABELS[state.startingPoint] : 'Not chosen yet'}
          </Text>
        </Body>
        <Body muted>
          Lessons completed: {completedLessons} · Practice steps rehearsed: {rehearsedSteps}
        </Body>
        <Action
          label="Reset local progress"
          variant="danger"
          onPress={confirmReset}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  settingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    minHeight: 48,
  },
  settingText: { flex: 1, gap: 2 },
  settingTitle: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  settingHint: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  divider: { backgroundColor: colors.border, height: 1 },
  boldValue: { color: colors.forest, fontWeight: '700' },
});
