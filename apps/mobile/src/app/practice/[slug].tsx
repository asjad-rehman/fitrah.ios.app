import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CHANGED_PRACTICE_PATHWAYS,
  mobileContentAdapter,
  PLANNED_PRACTICE_PATHWAYS,
} from '../../content/adapter';
import { PRACTICE_STEPS } from '../../content/guides/practice';
import { PRACTICE_COLORS, PracticeArt } from '../../design/practice-art';
import { Title } from '../../design/text';
import { colors, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  CollapsibleSection,
  Eyebrow,
  Notice,
  ProgressBar,
  DraftStatus,
  Screen,
  SourceCitationCard,
} from '../../design/ui';
import { PracticePlayer } from '../../features/demo/practice-player';
import { useGuest } from '../../state/guest-context';

export default function PracticeGuideScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { bottom } = useSafeAreaInsets();
  const { state, updatePreferences, toggleRehearsedStep, textMultiplier } = useGuest();

  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const planned = [...PLANNED_PRACTICE_PATHWAYS, ...CHANGED_PRACTICE_PATHWAYS].find(
    (p) => p.slug === slug,
  );
  const cover = planned && 'cover' in planned ? planned.cover : undefined;
  const guide = slug
    ? mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: sandboxEnabled })
    : undefined;

  const kind = planned?.category ?? 'salah';
  const tone = PRACTICE_COLORS[kind];

  if (!guide) {
    return (
      <Screen key="pending">
        <View style={[styles.hero, { backgroundColor: tone.fill, borderColor: tone.edge }]}>
          <PracticeArt kind={kind} cover={cover} height={150} />
          <View style={styles.heroText}>
            <Title size={28} header color="#FFFFFF">
              {planned?.title ?? 'Practice Guide'}
            </Title>
            <Text style={styles.heroBody} maxFontSizeMultiplier={1.5}>
              {planned?.summary ?? 'This guide is awaiting scholarly review before public release.'}
            </Text>
            <Text style={[styles.heroBody, { fontWeight: '700' }]} maxFontSizeMultiplier={1.5}>
              Pending qualified scholarly review
            </Text>
          </View>
        </View>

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

  const banner =
    guide.status !== 'published' ? (
      <DraftStatus
        onExit={() => {
          void updatePreferences({ reviewSandboxEnabled: false });
          router.replace('/practice');
        }}
      />
    ) : null;

  if (guide.steps.every((s) => PRACTICE_STEPS.has(s.id)))
    return <PracticePlayer key={guide.id} guide={guide} sources={sources} banner={banner} />;

  return (
    <View style={{ flex: 1 }}>
      <Screen key="guide">
        <View style={[styles.hero, { backgroundColor: tone.fill, borderColor: tone.edge }]}>
          <PracticeArt kind={kind} height={150} />
          <View style={styles.heroText}>
            <Title size={28} header color="#FFFFFF">
              {guide.title}
            </Title>
            <Text style={styles.heroBody} maxFontSizeMultiplier={1.5}>
              {guide.objective}
            </Text>
          </View>
        </View>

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
      {banner ? <View style={{ paddingBottom: bottom }}>{banner}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, borderBottomWidth: 7, overflow: 'hidden' },
  heroText: { padding: 18, gap: 6 },
  heroBody: { color: '#FFFFFF', fontSize: 16, lineHeight: 23 },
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
