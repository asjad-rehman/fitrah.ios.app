import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter, PLANNED_PRACTICE_PATHWAYS } from '../../content/adapter';
import { colors, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  CollapsibleSection,
  Eyebrow,
  Heading,
  HeroCard,
  Notice,
  PathIcon,
  ProgressBar,
  SandboxBanner,
  Screen,
  SourceCitationCard,
  StatusBadge,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

export default function PracticeGuideScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { state, updatePreferences, toggleRehearsedStep, textMultiplier } = useGuest();

  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const planned = PLANNED_PRACTICE_PATHWAYS.find((p) => p.slug === slug);
  const guide = slug
    ? mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: sandboxEnabled })
    : undefined;

  const heroTone =
    planned?.category === 'wudu' ? 'teal' : planned?.category === 'ramadan' ? 'plum' : 'forest';

  if (!guide) {
    return (
      <Screen key="pending">
        <HeroCard tone={heroTone}>
          <StatusBadge label="Pending qualified scholarly review" tone="onDark" />
          <Heading onDark>{planned?.title ?? 'Practice Guide'}</Heading>
          <Body muted onDark>
            {planned?.summary ?? 'This guide is awaiting scholarly review before public release.'}
          </Body>
        </HeroCard>

        <Notice tone="review" title="Not published for public guidance yet">
          Sabilo never publishes unreviewed Wudu, Salah, or Ramadan instructions as authoritative
          guidance. You can inspect non-authoritative draft fixtures in the opt-in Sandbox.
        </Notice>

        <View style={styles.actions}>
          <Action
            label="Preview in Draft Review Sandbox"
            onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
          />
          <Action
            label="Back to Practice"
            variant="secondary"
            onPress={() => router.navigate('/practice')}
          />
        </View>
      </Screen>
    );
  }

  const rehearsed = state.rehearsedGuideSteps[guide.id] ?? [];
  const sources = mobileContentAdapter.getSourcesByIds(guide.sourceIds, {
    includeDraftSandbox: sandboxEnabled,
  });

  return (
    <Screen key="guide">
      {guide.status !== 'published' ? (
        <SandboxBanner
          onExit={() => {
            void updatePreferences({ reviewSandboxEnabled: false });
            router.replace('/practice');
          }}
        />
      ) : null}

      <HeroCard tone={heroTone}>
        <View style={styles.heroHeaderRow}>
          <PathIcon
            kind={
              guide.category === 'wudu'
                ? 'droplet'
                : guide.category === 'ramadan'
                  ? 'crescent'
                  : 'arch'
            }
            color={colors.goldLight}
            bg="rgba(255,255,255,0.12)"
            size={40}
          />
          <StatusBadge
            label={guide.status === 'published' ? 'Published guide' : 'Draft fixture'}
            tone="onDark"
          />
        </View>
        <Heading onDark>{guide.title}</Heading>
        <Body muted onDark>
          {guide.objective}
        </Body>
      </HeroCard>

      <Card>
        <ProgressBar
          current={rehearsed.length}
          total={guide.steps.length}
          label="Rehearsal checklist (saved locally)"
        />
        <Text style={styles.scopeText}>Scope: {guide.schoolScope}</Text>
      </Card>

      <View style={styles.stepList}>
        {guide.steps.map((step, index) => {
          const checked = rehearsed.includes(step.id);
          return (
            <Card key={step.id} style={checked ? styles.stepCardDone : undefined}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`Step ${index + 1}: ${step.title}`}
                accessibilityState={{ checked }}
                onPress={() => void toggleRehearsedStep(guide.id, step.id)}
                style={styles.stepHeader}
              >
                <View style={[styles.stepNumber, checked && styles.stepNumberDone]}>
                  <Text style={[styles.stepNumberText, checked && styles.stepNumberTextDone]}>
                    {checked ? '✓' : index + 1}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Eyebrow>Step {index + 1}</Eyebrow>
                  <Text
                    style={[styles.stepTitle, { fontSize: Math.round(17 * textMultiplier) }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {step.title}
                  </Text>
                </View>
              </Pressable>

              <Body>{step.instruction}</Body>

              {step.arabic ? (
                <ArabicPassage
                  arabic={step.arabic}
                  transliteration={step.transliteration}
                  translation={step.translation ?? ''}
                  showTransliteration={state.preferences.showTransliteration}
                />
              ) : null}

              {step.schoolScope ? (
                <Notice tone="info" title="Where schools of thought differ">
                  {step.schoolScope}
                </Notice>
              ) : null}
            </Card>
          );
        })}
      </View>

      {sources.length > 0 ? (
        <CollapsibleSection
          title="Sources & verification"
          subtitle={`${sources.length} source record${sources.length === 1 ? '' : 's'} attached`}
        >
          {sources.map((src) => (
            <SourceCitationCard key={src.id} source={src} />
          ))}
        </CollapsibleSection>
      ) : null}

      <Action
        label="Back to Practice"
        variant="secondary"
        onPress={() => router.navigate('/practice')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scopeText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  stepList: { gap: spacing.md },
  stepCardDone: {
    borderColor: colors.forestBorder,
    backgroundColor: '#F6FBF8',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  stepNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  stepNumberText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  stepNumberTextDone: { color: colors.surface },
  stepTitle: { color: colors.ink, fontWeight: '700' },
  actions: { gap: spacing.sm },
});
