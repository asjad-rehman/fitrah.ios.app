import { router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { Character } from '../../design/characters';
import { ReadingRoom } from '../../design/reading-room';
import { searchSources, workerOrigin } from '../../features/assistant/source-search';
import type { ReadingLink } from '../../content/contracts';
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
import { useGame } from '../../state/game-context';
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
  const { guide } = useGame();
  const sandbox = state.preferences.reviewSandboxEnabled;
  const [question, setQuestion] = useState('');
  const [lastError, setLastError] = useState<AskErrorResponse | null>(null);

  const [setup, setSetup] = useState(false),
    [origin, setOrigin] = useState(process.env.EXPO_PUBLIC_ASK_ORIGIN ?? ''),
    [code, setCode] = useState('');
  const [links, setLinks] = useState<ReadingLink[] | null>(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const connected = Boolean(setup && workerOrigin(origin) && code.trim());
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

  const handleSubmit = async () => {
    if (controller.current) return;
    const result = submitAskOfflineUnavailable({ question }, publishedLessonIds);
    setLinks(null);
    setMessage('');
    if (result.status === 400 || !connected) {
      setLastError(result.error);
      AccessibilityInfo.announceForAccessibility(result.error.error.message);
      return;
    }
    setLastError(null);
    setBusy(true);
    Keyboard.dismiss();
    const active = new AbortController();
    controller.current = active;
    const timer = setTimeout(() => active.abort(), 16000);
    try {
      const found = await searchSources(origin, code, question.trim(), active.signal);
      setLinks(found);
      AccessibilityInfo.announceForAccessibility(found.length + ' reading links found.');
    } catch (e) {
      setMessage(
        e instanceof Error && e.name !== 'AbortError'
          ? e.message
          : 'The search timed out. Please try again.',
      );
    } finally {
      clearTimeout(timer);
      controller.current = null;
      setBusy(false);
    }
  };

  return (
    <Screen scrollRef={scrollRef}>
      {sandbox ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}
      <ReadingRoom />
      <View style={styles.host}>
        <Character name={guide} mood="resting" size={76} />
        <Bubble>
          <Title size={20} header>
            {sandbox ? 'Answers written in advance' : 'The reading room'}
          </Title>
          <Text style={styles.hostText} maxFontSizeMultiplier={1.5}>
            {sandbox
              ? 'Type a question and I will find the written ones that fit. You choose; I never guess.'
              : 'Look up passages in Qaf’s library. Scholar-reviewed answers will appear here when available.'}
          </Text>
        </Bubble>
      </View>

      <Card>
        <Subheading>{sandbox ? 'Try a question' : 'Find a source'}</Subheading>
        <Action
          disabled={busy}
          variant="secondary"
          label={setup ? 'Close private search' : 'Open private beta search'}
          onPress={() => {
            setSetup(!setup);
            setCode('');
            setLinks(null);
            setMessage('');
            setLastError(null);
          }}
        />
        {setup ? (
          <View style={{ gap: 8 }}>
            <Body>
              Use the Worker address and tester code supplied with your beta. Never enter a Qaf API
              key.
            </Body>
            <TextInput
              editable={!busy}
              accessibilityLabel="Sabilo Worker address"
              autoCapitalize="none"
              autoCorrect={false}
              value={origin}
              onChangeText={setOrigin}
              placeholder="https://sabilo-ask-beta.…workers.dev"
              style={styles.setting}
            />
            <TextInput
              editable={!busy}
              accessibilityLabel="Private tester code"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              value={code}
              onChangeText={setCode}
              style={styles.setting}
              placeholder="Private tester code"
            />
            <Body>
              Search sends your question to Qaf and its search providers. Leave out names and
              personal details. Sabilo does not save your question.
            </Body>
          </View>
        ) : null}

        <View style={styles.chipWrap}>
          {(sandbox ? WRITTEN_EXAMPLES : EXAMPLE_QUESTIONS).map((sample) => (
            <Pressable
              key={sample}
              accessibilityRole="button"
              disabled={busy}
              onPress={() => {
                setLinks(null);
                setMessage('');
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
          editable={!busy}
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
            setLinks(null);
            setMessage('');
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

        {/* In the Sandbox the written answers above take the place of sending, unless the private search is set up. */}
        {sandbox && !connected ? null : (
          <Action
            disabled={busy || (setup && !connected)}
            label={busy ? 'Searching…' : connected ? 'Send question to Qaf' : 'Send question'}
            onPress={() => void handleSubmit()}
          />
        )}
        {message ? (
          <Notice title="Search interrupted" tone="error">
            {message}
          </Notice>
        ) : null}
        {links ? (
          <View style={{ gap: 10 }}>
            <Subheading>{links.length ? 'Sources to explore' : 'No passages found'}</Subheading>
            <Body>
              {links.length
                ? 'These links open the original passages on Qaf. They have not been reviewed as answers to your question.'
                : 'Try a shorter topic or a book title.'}
            </Body>
            {links.map((link) => (
              <Action
                key={link.url}
                variant="secondary"
                label={link.title}
                onPress={() =>
                  void Linking.openURL(link.url).catch(() =>
                    setMessage('Could not open this source.'),
                  )
                }
              />
            ))}
          </View>
        ) : null}

        {lastError ? (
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
  setting: {
    minHeight: 48,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: colors.ink,
  },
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
