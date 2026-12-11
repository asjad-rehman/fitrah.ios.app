import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { ASK_TOPICS, answerById } from '../../content/ask/answers';
import { SCHOOL_ORDER, type School } from '../../content/guides/practice';
import { Title } from '../../design/text';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  Body,
  Card,
  Eyebrow,
  Notice,
  SandboxBanner,
  Screen,
  Subheading,
} from '../../design/ui';
import { SCHOOLS } from '../../features/demo/scene';
import { useGuest } from '../../state/guest-context';

/** The school chosen here is kept only while the app is open, and never saved. */
let chosen: School | null = null;

export default function AnswerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, updatePreferences, textMultiplier } = useGuest();
  const [school, setSchool] = useState<School | null>(chosen);
  const sandbox = state.preferences.reviewSandboxEnabled;
  const answer = id ? answerById(id) : undefined;

  if (!sandbox || !answer) {
    return (
      <Screen>
        <Notice tone="review" title="This answer is not available yet">
          Written answers wait for a qualified scholar's review before they are shown as guidance.
          Nothing has been made up in their place.
        </Notice>
        <Action label="Back to Ask" variant="secondary" onPress={() => router.navigate('/ask')} />
      </Screen>
    );
  }

  const topic = ASK_TOPICS.find((t) => t.id === answer.topic)?.title ?? '';
  const lessons = (answer.lessonIds ?? []).flatMap((slug) => {
    const l = mobileContentAdapter.getLessonBySlug(slug, { includeDraftSandbox: true });
    return l ? [{ slug, title: l.title }] : [];
  });
  const guides = (answer.guideSlugs ?? []).flatMap((slug) => {
    const g = mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: true });
    return g ? [{ slug, title: g.title }] : [];
  });
  const paragraph = {
    fontSize: Math.round(17 * textMultiplier),
    lineHeight: Math.round(25 * textMultiplier),
  };

  return (
    <Screen>
      <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />

      <View style={styles.head}>
        <Eyebrow>{topic} · Draft, not reviewed by a scholar</Eyebrow>
        <Title size={28} header>
          {answer.question}
        </Title>
      </View>

      <Card>
        <Text style={[styles.short, paragraph]} maxFontSizeMultiplier={1.6}>
          {answer.short}
        </Text>
        {answer.more.map((m) => (
          <Body key={m}>{m}</Body>
        ))}
      </Card>

      {answer.schools ? (
        <Card tone="parchment">
          <Subheading>Your school</Subheading>
          <Body>
            The four schools are shown one at a time. Choose the one you follow, or the one your
            local mosque follows.
          </Body>
          <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="School">
            {SCHOOL_ORDER.map((s) => {
              const on = s === school;
              return (
                <Pressable
                  key={s}
                  accessibilityRole="radio"
                  accessibilityLabel={SCHOOLS[s]}
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    chosen = s;
                    setSchool(s);
                  }}
                  style={[styles.choice, on && styles.choiceOn]}
                >
                  <Text
                    style={[styles.choiceText, on && styles.choiceTextOn]}
                    maxFontSizeMultiplier={1.6}
                  >
                    {SCHOOLS[s]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {school ? (
            <View style={styles.rule} accessible accessibilityLiveRegion="polite">
              <Text style={styles.ruleSchool} maxFontSizeMultiplier={1.6}>
                {SCHOOLS[school]}
              </Text>
              <Text style={[styles.ruleText, paragraph]} maxFontSizeMultiplier={1.6}>
                {answer.schools[school]}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : null}

      {answer.caution ? (
        <Notice tone="review" title="About your own case">
          {answer.caution}
        </Notice>
      ) : null}

      <View style={styles.sources}>
        <Subheading>From the sources</Subheading>
        {answer.passages.map((p) => (
          <ArabicPassage
            key={p.label + p.english.slice(0, 20)}
            label={p.label}
            arabic={p.arabic}
            translation={p.english}
          />
        ))}
        <Text style={styles.small} maxFontSizeMultiplier={1.6}>
          The Arabic is copied from printed editions. The English is Sabilo's own draft.
          {answer.schools ? ' Each school’s rule is taken from its own books.' : ''}
        </Text>
      </View>

      {lessons.length + guides.length > 0 ? (
        <Card>
          <Subheading>Learn more</Subheading>
          {lessons.map((l) => (
            <Action
              key={l.slug}
              label={`Lesson: ${l.title}`}
              variant="secondary"
              onPress={() => router.push(`/lesson/${l.slug}`)}
            />
          ))}
          {guides.map((g) => (
            <Action
              key={g.slug}
              label={`Practice: ${g.title}`}
              variant="secondary"
              onPress={() => router.push(`/practice/${g.slug}`)}
            />
          ))}
        </Card>
      ) : null}

      <Text style={styles.small} maxFontSizeMultiplier={1.6}>
        This answer was written in advance from the sources above. It is not a personal ruling.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
  short: { color: colors.ink, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choice: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  choiceOn: { backgroundColor: colors.forest, borderColor: colors.forest },
  choiceText: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  choiceTextOn: { color: colors.inkOnDark },
  rule: {
    gap: 4,
    padding: spacing.md,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.forestBorder,
  },
  ruleSchool: { color: colors.forestDark, fontSize: 13, fontWeight: '800' },
  ruleText: { color: colors.ink },
  sources: { gap: spacing.sm },
  small: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
