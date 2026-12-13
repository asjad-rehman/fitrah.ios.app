import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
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
import type { ReadingLink } from '../../content/contracts';
import { Character } from '../../design/characters';
import { Bubble } from '../../design/game-ui';
import { ReadingRoom } from '../../design/reading-room';
import { Title } from '../../design/text';
import { colors, radii, spacing } from '../../design/tokens';
import {
  Action,
  Body,
  Card,
  Notice,
  Screen,
  Subheading,
  type ScreenScrollRef,
} from '../../design/ui';
import {
  AnswerBrowser,
  AnswerSuggestions,
  ElsewhereCard,
  SafetyNotice,
} from '../../features/assistant/answer-finder';
import { soundsUnsafe } from '../../features/assistant/match';
import { searchSources, workerOrigin } from '../../features/assistant/source-search';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';

const EXAMPLES = [
  'Does bleeding break wudu?',
  'What do Muslims believe?',
  'What does Bismillah mean?',
];

export default function AskScreen() {
  const { effectiveReduceMotion, textMultiplier, state } = useGuest();
  const { guide } = useGame();
  const sandbox = state.preferences.reviewSandboxEnabled;
  const configuredOrigin = workerOrigin(process.env.EXPO_PUBLIC_ASK_ORIGIN ?? '');
  const allowManualOrigin = __DEV__ && !configuredOrigin;
  const [origin, setOrigin] = useState(configuredOrigin ?? '');
  const [question, setQuestion] = useState('');
  const [code, setCode] = useState('');
  const [isEditingCode, setEditingCode] = useState(false);
  const [links, setLinks] = useState<ReadingLink[] | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const search = useRef<AbortController | null>(null);
  const scrollRef = useRef<ScreenScrollRef | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const resultsRef = useRef<ComponentRef<typeof View> | null>(null);
  const headerHeight = useHeaderHeight();
  const unsafe = soundsUnsafe(question);

  useEffect(() => () => search.current?.abort(), []);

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

  useEffect(() => {
    const content = scrollRef.current?.getInnerViewRef();
    if (!content || (!links && !message && !isEditingCode)) return;
    resultsRef.current?.measureLayout(content, (_x, y) => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - spacing.md),
        animated: !effectiveReduceMotion,
      });
    });
  }, [links, message, isEditingCode, effectiveReduceMotion]);

  const changeQuestion = (text: string) => {
    setQuestion(text);
    setLinks(null);
    setMessage('');
  };

  const submit = async () => {
    if (search.current || unsafe) return;
    setMessage('');
    setLinks(null);
    if (!question.trim()) {
      inputRef.current?.focus();
      setMessage('Enter a question or choose an example.');
      return;
    }
    if (!configuredOrigin && !allowManualOrigin) {
      setMessage('Source search is unavailable in this build.');
      return;
    }
    if (!workerOrigin(origin) || !code.trim()) {
      setEditingCode(true);
      return;
    }

    Keyboard.dismiss();
    setEditingCode(false);
    setBusy(true);
    const active = new AbortController();
    search.current = active;
    const timer = setTimeout(() => active.abort(), 16000);
    try {
      const result = await searchSources(origin, code, question.trim(), active.signal);
      setLinks(result);
      AccessibilityInfo.announceForAccessibility(
        result.length === 0 ? 'No passages found.' : `${result.length} reading links found.`,
      );
    } catch (error) {
      const detail = active.signal.aborted
        ? 'The search timed out. Please try again.'
        : error instanceof Error
          ? error.message
          : 'Source search is unavailable. Please try again.';
      setMessage(detail);
      AccessibilityInfo.announceForAccessibility(detail);
    } finally {
      clearTimeout(timer);
      search.current = null;
      setBusy(false);
    }
  };

  return (
    <Screen scrollRef={scrollRef}>
      <View style={styles.host}>
        <Character name={guide} mood="resting" size={76} />
        <Bubble>
          <Title size={22} header>
            Ask Sabilo
          </Title>
          <Text style={styles.hostText} maxFontSizeMultiplier={1.5}>
            Look up passages in Qaf’s library. Start with a topic or a book.
          </Text>
        </Bubble>
      </View>

      <Card>
        <Subheading>What would you like to look up?</Subheading>
        <TextInput
          editable={!busy}
          ref={inputRef}
          onContentSizeChange={revealInput}
          accessibilityLabel="Question for Ask"
          multiline
          maxLength={1000}
          placeholder="Ask about wudu, prayer or belief…"
          placeholderTextColor={colors.muted}
          value={question}
          onChangeText={changeQuestion}
          style={[
            styles.input,
            {
              fontSize: Math.round(16 * textMultiplier),
              lineHeight: Math.round(23 * textMultiplier),
            },
          ]}
        />
        <View style={styles.chipWrap}>
          {EXAMPLES.map((sample) => (
            <Pressable
              key={sample}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={() => changeQuestion(sample)}
              style={({ pressed }) => [styles.promptChip, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.promptChipText}>{sample}</Text>
            </Pressable>
          ))}
        </View>
        {unsafe ? (
          <SafetyNotice />
        ) : (
          <>
            <Body muted>
              Search sends your question to Qaf. Leave out names and personal details.
            </Body>
            {isEditingCode ? null : (
              <Action
                label={busy ? 'Searching…' : 'Search Qaf sources'}
                disabled={busy}
                onPress={() => void submit()}
              />
            )}
          </>
        )}

        <View ref={resultsRef} collapsable={false} style={styles.results}>
          {isEditingCode && !unsafe ? (
            <>
              <Subheading>Enter your beta tester code</Subheading>
              <Body muted>Use the private tester code supplied with your beta access.</Body>
              {allowManualOrigin ? (
                <TextInput
                  accessibilityLabel="Sabilo Worker address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={origin}
                  onChangeText={setOrigin}
                  placeholder="Sabilo Worker address"
                  style={styles.setting}
                />
              ) : null}
              <TextInput
                accessibilityLabel="Private tester code"
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                value={code}
                onChangeText={setCode}
                placeholder="Private tester code"
                style={styles.setting}
              />
              <Action
                label="Search Qaf sources"
                disabled={!code.trim() || !workerOrigin(origin)}
                onPress={() => void submit()}
              />
              <Action label="Cancel" variant="secondary" onPress={() => setEditingCode(false)} />
            </>
          ) : null}

          {message ? (
            <Notice title="Source search" tone="error">
              {message}
            </Notice>
          ) : null}

          {links ? (
            <>
              <Subheading>{links.length ? 'Sources to explore' : 'No passages found'}</Subheading>
              <Body muted>
                {links.length
                  ? 'Open a passage on Qaf to read it in context.'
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
            </>
          ) : null}
        </View>
        {code && !isEditingCode && !unsafe ? (
          <Action
            label="Change tester code"
            variant="secondary"
            disabled={busy}
            onPress={() => setEditingCode(true)}
          />
        ) : null}
      </Card>

      {sandbox ? (
        <>
          <Card>
            <Subheading>Written answers · Draft preview</Subheading>
            <Body muted>These answers are available offline and awaiting scholarly review.</Body>
            {unsafe ? null : <AnswerSuggestions typed={question} />}
          </Card>
          <AnswerBrowser />
        </>
      ) : null}
      <ElsewhereCard />
      <ReadingRoom />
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
  results: { gap: spacing.sm },
});
