import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CHANGED_PRACTICE_PATHWAYS,
  mobileContentAdapter,
  PLANNED_PRACTICE_PATHWAYS,
} from '../../content/adapter';
import { Character } from '../../design/characters';
import { Bubble, Meter } from '../../design/game-ui';
import { PRACTICE_COLORS, PracticeArt } from '../../design/practice-art';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { Action, SandboxBanner } from '../../design/ui';
import { useGuest } from '../../state/guest-context';

type Pathway =
  (typeof PLANNED_PRACTICE_PATHWAYS)[number] | (typeof CHANGED_PRACTICE_PATHWAYS)[number];

export default function PracticeScreen() {
  const { state, updatePreferences } = useGuest();
  const sandbox = state.preferences.reviewSandboxEnabled;

  const card = (pathway: Pathway) => {
    const guide = mobileContentAdapter.getGuideBySlug(pathway.slug, {
      includeDraftSandbox: sandbox,
    });
    // Steps saved from an earlier version of a guide are not counted.
    const saved = guide ? (state.rehearsedGuideSteps[guide.id] ?? []) : [];
    const done = guide ? guide.steps.filter((s) => saved.includes(s.id)).length : 0;
    const total = guide ? guide.steps.length : pathway.sectionCount;
    const review = !guide
      ? 'Pending scholarly review'
      : guide.status !== 'published'
        ? 'Draft, not reviewed by a scholar'
        : null;
    const tone = PRACTICE_COLORS[pathway.category];
    // This label replaces everything inside the card for screen readers, so it
    // has to carry the review status and progress as well as the title.
    const label = [
      `Open ${pathway.title}`,
      review,
      guide ? `${done} of ${total} steps rehearsed` : `${total} planned steps`,
      pathway.summary,
    ]
      .filter(Boolean)
      .join('. ');
    return (
      <Pressable
        key={pathway.slug}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => router.push(`/practice/${pathway.slug}`)}
        style={({ pressed }) => [
          styles.card,
          {
            borderColor: tone.edge,
            backgroundColor: tone.soft,
            borderBottomWidth: pressed ? 3 : 8,
            marginTop: pressed ? 5 : 0,
          },
        ]}
      >
        <PracticeArt
          kind={pathway.category}
          cover={'cover' in pathway ? pathway.cover : undefined}
        />
        <View style={styles.cardBody}>
          <Title size={24}>{pathway.title}</Title>
          <Text style={styles.body} maxFontSizeMultiplier={1.5}>
            {pathway.summary}
          </Text>
          {guide ? (
            <View style={styles.meter}>
              <Meter value={done} total={total} color={tone.fill} track="#FFFFFF" />
              <Title size={15} color={tone.edge}>{`${done} of ${total}`}</Title>
            </View>
          ) : null}
          {review ? (
            <Text style={[styles.review, { color: tone.edge }]} maxFontSizeMultiplier={1.5}>
              {review}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      {sandbox ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.host}>
          <Character name="nahla" mood="encouraging" size={100} />
          <Bubble>
            <Title size={19} header>
              Pick any one. Nothing is locked.
            </Title>
            <Text style={styles.small} maxFontSizeMultiplier={1.5}>
              This is rehearsal, so it earns no sparks. Worship is never scored here.
            </Text>
          </Bubble>
        </View>

        {PLANNED_PRACTICE_PATHWAYS.map(card)}

        <View style={styles.group}>
          <Title size={24} header>
            When things change
          </Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            No water, an illness, a journey, or socks you would rather keep on. Wudu and prayer make
            room for it.
          </Text>
        </View>
        {CHANGED_PRACTICE_PATHWAYS.map(card)}

        {!sandbox ? (
          <Action
            label="Preview guides in Draft Review Sandbox"
            variant="secondary"
            onPress={() => void updatePreferences({ reviewSandboxEnabled: true })}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40, gap: 18 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  group: { gap: 4, paddingTop: 10 },
  small: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  card: { borderRadius: 28, borderWidth: 2, overflow: 'hidden' },
  cardBody: { padding: 18, gap: 8 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  review: { fontSize: 15, fontWeight: '700' },
});
