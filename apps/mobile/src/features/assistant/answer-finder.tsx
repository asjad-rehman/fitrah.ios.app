import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { ASK_TOPICS, DRAFT_ANSWERS, type AskTopic } from '../../content/ask/answers';
import { Title } from '../../design/text';
import { colors, radii, spacing } from '../../design/tokens';
import { Action, Body, Card, Notice, Subheading } from '../../design/ui';
import { soundsUnsafe, suggest } from './match';

/** A written question the person can open. Never presented as the answer itself. */
function QuestionButton({ id, question }: { id: string; question: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open the written answer to: ${question}`}
      accessibilityHint="Draft, not reviewed by a scholar"
      onPress={() => router.push(`/answer/${id}`)}
      style={({ pressed }) => [styles.question, pressed && styles.pressed]}
    >
      <Text style={styles.questionText} maxFontSizeMultiplier={1.6}>
        {question}
      </Text>
      <Text style={styles.chevron} importantForAccessibility="no">
        ›
      </Text>
    </Pressable>
  );
}

/** Shown before anything else when what was typed suggests someone may be in danger. */
export function SafetyNotice() {
  return (
    <View style={styles.safety} accessible accessibilityRole="alert">
      <Title size={18} color={colors.errorDark}>
        Are you safe right now?
      </Title>
      <Text style={styles.safetyText} maxFontSizeMultiplier={1.6}>
        If you or someone else is in danger, or you are thinking about harming yourself, please
        contact your local emergency services or someone you trust now. You matter.
      </Text>
    </View>
  );
}

/**
 * The questions that fit what has been typed, for the person to choose from. Matching runs
 * on the phone; nothing typed is sent or kept.
 */
export function AnswerSuggestions({ typed }: { typed: string }) {
  const trimmed = typed.trim();
  const found = useMemo(() => suggest(trimmed), [trimmed]);
  const unsafe = useMemo(() => soundsUnsafe(trimmed), [trimmed]);
  const [settled, setSettled] = useState(trimmed);

  // Read the result out once typing pauses, not on every letter.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(trimmed), 700);
    return () => clearTimeout(timer);
  }, [trimmed]);
  useEffect(() => {
    if (!settled) return;
    AccessibilityInfo.announceForAccessibility(
      found.length === 0
        ? 'No written question matches yet.'
        : `${found.length} written ${found.length === 1 ? 'question matches' : 'questions match'}.`,
    );
    // Only when typing settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  if (!trimmed) return null;

  return (
    <View style={styles.results}>
      {unsafe ? <SafetyNotice /> : null}
      {found.length > 0 ? (
        <>
          <Subheading>Did you mean one of these?</Subheading>
          {found.map(({ answer }) => (
            <QuestionButton key={answer.id} id={answer.id} question={answer.question} />
          ))}
          <Text style={styles.small} maxFontSizeMultiplier={1.6}>
            These are questions answered in advance. Pick the one that is yours, or keep typing.
          </Text>
        </>
      ) : (
        <Notice tone="info" title="No written answer matches this yet">
          Sabilo only shows answers written in advance from named sources. Try other words, browse
          the questions below, open a lesson or Practice, or ask a qualified scholar.
        </Notice>
      )}
    </View>
  );
}

/** Every written question, grouped by topic. */
export function AnswerBrowser() {
  const [topic, setTopic] = useState<AskTopic>('starting');
  const shown = DRAFT_ANSWERS.filter((a) => a.topic === topic);
  return (
    <Card>
      <Subheading>Browse the questions</Subheading>
      <View style={styles.topics} accessibilityRole="tablist">
        {ASK_TOPICS.map((t) => {
          const on = t.id === topic;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t.title}, ${DRAFT_ANSWERS.filter((a) => a.topic === t.id).length} questions`}
              onPress={() => setTopic(t.id)}
              style={[styles.topic, on && styles.topicOn]}
            >
              <Text
                style={[styles.topicText, on && styles.topicTextOn]}
                maxFontSizeMultiplier={1.6}
              >
                {t.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {shown.map((a) => (
        <QuestionButton key={a.id} id={a.id} question={a.question} />
      ))}
    </Card>
  );
}

/** When nothing fits: other places to go. */
export function ElsewhereCard() {
  return (
    <Card tone="parchment">
      <Subheading>Not here?</Subheading>
      <Body>
        Walk a chapter on Journey, rehearse wudu and prayer in Practice, or take your question to a
        qualified scholar, such as the imam of a local mosque.
      </Body>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Action label="Journey" variant="secondary" onPress={() => router.navigate('/')} />
        </View>
        <View style={{ flex: 1 }}>
          <Action
            label="Practice"
            variant="secondary"
            onPress={() => router.navigate('/practice')}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  results: { gap: spacing.sm },
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.control,
    borderWidth: 1.5,
    borderColor: colors.forestBorder,
    backgroundColor: colors.forestSoft,
  },
  pressed: { opacity: 0.85 },
  questionText: { flex: 1, color: colors.forestDark, fontSize: 16, fontWeight: '700' },
  chevron: { color: colors.forest, fontSize: 24, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  safety: {
    gap: 6,
    padding: spacing.md,
    borderRadius: radii.control,
    borderWidth: 2,
    borderColor: colors.clayBorder,
    backgroundColor: colors.errorSoft,
  },
  safetyText: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  topic: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  topicOn: { backgroundColor: colors.forest, borderColor: colors.forest },
  topicText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  topicTextOn: { color: colors.inkOnDark },
  row: { flexDirection: 'row', gap: spacing.sm },
});
