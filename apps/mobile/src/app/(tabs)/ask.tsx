import { router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { Character } from '../../design/characters';
import { Bubble } from '../../design/game-ui';
import { Title } from '../../design/text';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Card,
  Notice,
  Screen,
  SandboxBanner,
  type ScreenScrollRef,
  Subheading,
} from '../../design/ui';
import {
  AnswerBrowser,
  AnswerSuggestions,
  ElsewhereCard,
} from '../../features/assistant/answer-finder';
import {
  submitAskOfflineUnavailable,
  type AskErrorResponse,
} from '../../features/assistant/contract';
import { useGuest } from '../../state/guest-context';

/** Written answers, shown only in the Draft Review Sandbox until a scholar approves them. */
const WRITTEN_EXAMPLES = [
  'Does bleeding break wudu?',
  'Can I pray anywhere?',
  'What do Muslims believe?',
] as const;

const EXAMPLE_QUESTIONS = [
  'What is the difference between wudu and ghusl?',
  'How do I prepare calmly for my first Ramadan?',
  'What does Bismillah mean?',
] as const;

export default function AskScreen() {
  const { effectiveReduceMotion, textMultiplier, state, updatePreferences } = useGuest();
  const sandbox = state.preferences.reviewSandboxEnabled;
  const [question, setQuestion] = useState('');
  const [lastError, setLastError] = useState<AskErrorResponse | null>(null);

  const scrollRef = useRef<ScreenScrollRef | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const headerHeight = useHeaderHeight();

  // Left alone, the keyboard leaves only the first line visible. Lift the whole
  // field above it, and again as a longer question wraps onto new lines.
  const revealInput = useCallback(() => {
    if (!inputRef.current?.isFocused() || !Keyboard.isVisible()) return;
    scrollRef.current?.scrollResponderScrollNativeHandleToKeyboard(
      inputRef.current,
      headerHeight + spacing.md,
      true,
    );
  }, [headerHeight]);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', revealInput);
    return () => subscription.remove();
  }, [revealInput]);

  // The reply appears under the Send button, below the fold on most phones. Bring
  // the question to the top so it and its reply are read together.
  useEffect(() => {
    const content = scrollRef.current?.getInnerViewRef();
    if (!lastError || !content) return;
    inputRef.current?.measureLayout(content, (_x, y) => {
      scrollRef.current?.scrollTo({ y: y - spacing.lg, animated: !effectiveReduceMotion });
    });
  }, [lastError, effectiveReduceMotion]);

  const publishedCatalog = mobileContentAdapter.getCatalog({ includeDraftSandbox: false });
  const publishedLessonIds = new Set(publishedCatalog.lessons.map((l) => l.id));

  const handleSubmit = () => {
    const result = submitAskOfflineUnavailable({ question }, publishedLessonIds);
    setLastError(result.error);
    AccessibilityInfo.announceForAccessibility(result.error.error.message);
  };

  return (
    <Screen scrollRef={scrollRef}>
      {sandbox ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}
      <View style={styles.host}>
        <Character name="fanoos" mood="resting" size={112} />
        <Bubble>
          <Title size={20} header>
            {sandbox ? 'Answers written in advance' : 'Retrieval is not connected yet'}
          </Title>
          <Text style={styles.hostText} maxFontSizeMultiplier={1.5}>
            {sandbox
              ? 'Type a question and I will find the written ones that fit. You choose; I never guess.'
              : 'When it is, I will answer only from reviewed sources, and say so when I do not know.'}
          </Text>
        </Bubble>
      </View>

      <Card>
        <Subheading>Try a question</Subheading>

        <View style={styles.chipWrap}>
          {(sandbox ? WRITTEN_EXAMPLES : EXAMPLE_QUESTIONS).map((sample) => (
            <Pressable
              key={sample}
              accessibilityRole="button"
              onPress={() => {
                setQuestion(sample);
                setLastError(null);
              }}
              style={({ pressed }) => [styles.promptChip, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.promptChipText}>{sample}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          ref={inputRef}
          onContentSizeChange={revealInput}
          accessibilityLabel="Question for Ask"
          accessibilityHint="Enter a question between 1 and 1000 characters"
          multiline
          maxLength={1000}
          placeholder="Type a question about a lesson or practice…"
          placeholderTextColor={colors.muted}
          value={question}
          onChangeText={(text) => {
            setQuestion(text);
            if (lastError) setLastError(null);
          }}
          style={[
            styles.input,
            {
              fontSize: Math.round(16 * textMultiplier),
              lineHeight: Math.round(23 * textMultiplier),
            },
          ]}
        />

        <View style={styles.inputMetaRow}>
          <Text style={styles.charCount}>{question.trim().length}/1000 characters</Text>
          <Text style={styles.charCount}>Not saved on device</Text>
        </View>

        {sandbox ? <AnswerSuggestions typed={question} /> : null}

        {sandbox ? null : <Action label="Send question" onPress={handleSubmit} />}

        {lastError && !sandbox ? (
          <Notice
            tone={lastError.error.code === 'invalid_request' ? 'error' : 'review'}
            title={
              lastError.error.code === 'invalid_request'
                ? 'Please check your question'
                : 'Ask is currently unavailable (503)'
            }
          >
            {lastError.error.message}
          </Notice>
        ) : null}
      </Card>

      {sandbox ? <AnswerBrowser /> : null}
      {sandbox ? <ElsewhereCard /> : null}

      {sandbox ? null : (
        <Card tone="parchment">
          <Subheading>In the meantime</Subheading>
          <Body>Walk a chapter on Journey, or rehearse wudu, prayer and Ramadan in Practice.</Body>
          <View style={styles.quickRow}>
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
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  host: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  hostText: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  promptChip: {
    backgroundColor: colors.forestSoft,
    borderColor: colors.forestBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promptChipText: { color: colors.forest, fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderStrong,
    borderRadius: radii.control,
    borderWidth: 1.5,
    color: colors.ink,
    minHeight: 100,
    padding: spacing.md,
    textAlignVertical: 'top',
  },
  inputMetaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  charCount: { color: colors.muted, fontSize: 12 },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
});
