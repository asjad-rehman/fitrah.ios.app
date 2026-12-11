import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter, PLANNED_PRACTICE_PATHWAYS } from '../../content/adapter';
import { colors, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Card,
  Eyebrow,
  Heading,
  Notice,
  SandboxBanner,
  Screen,
  StatusBadge,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';

export default function PracticeScreen() {
  const { state, updatePreferences } = useGuest();
  const sandboxEnabled = state.preferences.reviewSandboxEnabled;
  const catalog = mobileContentAdapter.getCatalog({ includeDraftSandbox: sandboxEnabled });

  return (
    <Screen>
      {sandboxEnabled ? (
        <SandboxBanner
          onExit={() => void updatePreferences({ reviewSandboxEnabled: false })}
        />
      ) : null}

      <View style={styles.intro}>
        <Eyebrow>Practice · Direct Access</Eyebrow>
        <Heading>Practical guides, open to everyone.</Heading>
        <Body muted>
          No lessons to unlock first. Open Wudu, Two-Rakah Salah rehearsal, or your First Ramadan
          pathway whenever you need them.
        </Body>
      </View>

      {!sandboxEnabled ? (
        <Notice
          tone="review"
          title="Guides are awaiting qualified scholarly review"
          action={
            <Action
              label="Inspect draft guides in Sandbox"
              variant="secondary"
              onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
            />
          }
        >
          Sabilo does not display unreviewed religious instructions as public guidance. You can
          inspect the planned structure below or opt into the non-authoritative Draft Review
          Sandbox.
        </Notice>
      ) : null}

      {PLANNED_PRACTICE_PATHWAYS.map((pathway) => {
        const activeGuide = catalog.guides.find((g) => g.slug === pathway.slug);
        const rehearsedCount = activeGuide
          ? (state.rehearsedGuideSteps[activeGuide.id]?.length ?? 0)
          : 0;
        const totalSteps = activeGuide?.steps.length ?? pathway.sectionCount;

        return (
          <Pressable
            key={pathway.slug}
            accessibilityRole="button"
            accessibilityLabel={`Open ${pathway.title}`}
            accessibilityHint={pathway.summary}
            onPress={() => router.push(`/practice/${pathway.slug}`)}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Card>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{pathway.title}</Text>
                <StatusBadge
                  label={
                    activeGuide?.status === 'published'
                      ? 'Published'
                      : activeGuide
                        ? 'Draft sandbox'
                        : 'Pending review'
                  }
                  tone={
                    activeGuide?.status === 'published'
                      ? 'published'
                      : activeGuide
                        ? 'sandbox'
                        : 'pending'
                  }
                />
              </View>
              <Body muted>{pathway.summary}</Body>
              <View style={styles.cardFooter}>
                <Text style={styles.metaText}>
                  {activeGuide
                    ? `${rehearsedCount} of ${totalSteps} steps rehearsed`
                    : `${totalSteps} sections planned`}
                </Text>
                <Text style={styles.openLink}>Open →</Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  cardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  cardTitle: { color: colors.forest, flexShrink: 1, fontSize: 20, fontWeight: '700' },
  cardFooter: {
    alignItems: 'center',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingTop: spacing.md,
  },
  metaText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  openLink: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
