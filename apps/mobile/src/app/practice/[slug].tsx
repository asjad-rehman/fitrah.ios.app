import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter, PLANNED_PRACTICE_PATHWAYS } from '../../content/adapter';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  Eyebrow,
  Heading,
  Notice,
  ProgressBar,
  SandboxBanner,
  Screen,
  SourceCitationCard,
  StatusBadge,
  Subheading,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

export default function PracticeGuideScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { state, updatePreferences, toggleRehearsedStep } = useGuest();
  const sandboxEnabled = state.preferences.reviewSandboxEnabled;

  const pathway = PLANNED_PRACTICE_PATHWAYS.find((p) => p.slug === slug);
  const guide = slug
    ? mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: sandboxEnabled })
    : undefined;

  if (!pathway && !guide) {
    return (
      <Screen>
        <Heading>Practice guide not found</Heading>
        <Body muted>The requested practice guide could not be located.</Body>
        <Action label="All Practice guides" onPress={() => router.replace('/practice')} />
      </Screen>
    );
  }

  if (!guide) {
    return (
      <Screen>
        <View style={styles.header}>
          <Eyebrow>Practice · Direct Access</Eyebrow>
          <Heading>{pathway!.title}</Heading>
          <Body muted>{pathway!.summary}</Body>
          <StatusBadge label="Pending qualified scholarly review" tone="pending" />
        </View>

        <Notice
          tone="review"
          title="Religious steps are held until scholarly approval"
          action={
            <Action
              label="Inspect draft fixture in Sandbox"
              variant="secondary"
              onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
            />
          }
        >
          Sabilo will not present unreviewed wudu, prayer, or Ramadan instructions as authoritative
          guidance. For personal practice right now, a local mosque or knowledgeable teacher is the
          best guide.
        </Notice>

        <Action label="Back to Practice" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const rehearsed = state.rehearsedGuideSteps[guide.id] ?? [];
  const sources = mobileContentAdapter.getSourcesByIds(guide.sourceIds, {
    includeDraftSandbox: sandboxEnabled,
  });

  const handleToggle = async (stepId: string, stepTitle: string) => {
    const alreadyDone = rehearsed.includes(stepId);
    await toggleRehearsedStep(guide.id, stepId);
    AccessibilityInfo.announceForAccessibility(
      alreadyDone ? `Unchecked ${stepTitle}` : `Marked ${stepTitle} as rehearsed`,
    );
  };

  return (
    <Screen>
      {guide.status !== 'published' ? (
        <SandboxBanner
          onExit={() => void updatePreferences({ reviewSandboxEnabled: false })}
        />
      ) : null}

      <View style={styles.header}>
        <Eyebrow>Practice · Direct Access</Eyebrow>
        <Heading>{guide.title}</Heading>
        <Body muted>{guide.objective}</Body>
      </View>

      <Notice tone="info" title="School-of-thought scope">
        {guide.schoolScope}
      </Notice>

      <Card tone="parchment">
        <ProgressBar
          current={rehearsed.length}
          total={guide.steps.length}
          label="Steps rehearsed on this device"
        />
      </Card>

      {guide.steps.map((step, index) => {
        const checked = rehearsed.includes(step.id);
        return (
          <Card key={step.id}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepNum}>STEP {index + 1}</Text>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`Mark step ${index + 1}, ${step.title}, as rehearsed`}
                accessibilityState={{ checked }}
                onPress={() => void handleToggle(step.id, step.title)}
                style={({ pressed }) => [
                  styles.checkPill,
                  checked && styles.checkPillDone,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.checkPillText, checked && styles.checkPillTextDone]}>
                  {checked ? 'Rehearsed' : 'Mark rehearsed'}
                </Text>
              </Pressable>
            </View>

            <Subheading>{step.title}</Subheading>
            <Body>{step.instruction}</Body>

            {step.arabic && step.translation ? (
              <ArabicPassage
                arabic={step.arabic}
                transliteration={step.transliteration}
                translation={step.translation}
                showTransliteration={state.preferences.showTransliteration}
              />
            ) : null}

            {step.schoolScope ? (
              <View style={styles.scopeBox}>
                <Text style={styles.scopeLabel}>School-specific note</Text>
                <Text style={styles.scopeText}>{step.schoolScope}</Text>
              </View>
            ) : null}
          </Card>
        );
      })}

      {sources.length > 0 ? (
        <View style={styles.sourcesBlock}>
          <Text style={styles.sourcesTitle}>Sources & verification</Text>
          {sources.map((src) => (
            <SourceCitationCard key={src.id} source={src} />
          ))}
        </View>
      ) : null}

      <Action label="Back to Practice" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  stepHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepNum: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  checkPill: {
    backgroundColor: colors.canvas,
    borderColor: colors.forest,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 14,
  },
  checkPillDone: { backgroundColor: colors.forest, borderColor: colors.forest },
  checkPillText: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  checkPillTextDone: { color: colors.surface },
  scopeBox: {
    backgroundColor: colors.forestSoft,
    borderRadius: radii.control,
    gap: 4,
    padding: spacing.md,
  },
  scopeLabel: { color: colors.forest, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  scopeText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  sourcesBlock: { gap: spacing.sm },
  sourcesTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  pressed: { opacity: 0.78 },
});
