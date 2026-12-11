import { router } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextInput, View } from 'react-native';
import { mobileContentAdapter } from '../../content/adapter';
import { colors, radii, spacing } from '../../design/tokens';
import { Action, Body, Card, Eyebrow, Heading, Notice, Screen } from '../../design/ui';
import { submitAskOfflineUnavailable, type AskErrorResponse } from '../../features/assistant/contract';

export default function AskScreen() {
  const [question, setQuestion] = useState('');
  const [lastError, setLastError] = useState<AskErrorResponse | null>(null);

  const publishedCatalog = mobileContentAdapter.getCatalog({ includeDraftSandbox: false });
  const publishedLessonIds = new Set(publishedCatalog.lessons.map((l) => l.id));

  const handleCheckAsk = () => {
    const res = submitAskOfflineUnavailable({ question }, publishedLessonIds);
    setLastError(res.error);
    AccessibilityInfo.announceForAccessibility(res.error.error.message);
  };

  return (
    <Screen keyboardAware>
      <View style={styles.intro}>
        <Eyebrow>Ask Sabilo</Eyebrow>
        <Heading>Questions deserve verified sources.</Heading>
        <Body muted>
          Sabilo’s assistant is planned to answer only from verified sources and abstain when it
          cannot. Live retrieval is not configured yet, so no answer or citation will ever be
          fabricated.
        </Body>
      </View>

      <Notice tone="error" title="Source-grounded assistant is currently unavailable">
        Live Qaf retrieval and model services are not enabled in this build. For personal rulings
        about health, family, or legal matters, please consult a qualified scholar or appropriate
        professional.
      </Notice>

      <Card tone="parchment">
        <Text style={styles.inputLabel}>Preview request boundary (offline)</Text>
        <TextInput
          accessibilityLabel="Ask a question (assistant currently unavailable)"
          accessibilityHint="Validates question length locally; live answers are unavailable"
          multiline
          numberOfLines={3}
          onChangeText={(text) => {
            setQuestion(text);
            if (lastError) setLastError(null);
          }}
          placeholder="For example: What is wudu?"
          placeholderTextColor={colors.muted}
          style={styles.input}
          textAlignVertical="top"
          value={question}
        />
        <Text style={styles.charCount}>{question.trim().length} / 1000 characters</Text>
        <Action
          label="Check assistant availability"
          variant="secondary"
          onPress={handleCheckAsk}
        />
        {lastError ? (
          <Notice
            tone={lastError.error.code === 'invalid_request' ? 'review' : 'error'}
            title={`Status: ${lastError.error.code}`}
          >
            {lastError.error.message}
          </Notice>
        ) : null}
      </Card>

      <View style={styles.links}>
        <Action label="Continue your Journey" onPress={() => router.navigate('/')} />
        <Action
          label="Open Practice guides"
          variant="secondary"
          onPress={() => router.navigate('/practice')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  inputLabel: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    minHeight: 88,
    padding: spacing.md,
  },
  charCount: { color: colors.muted, fontSize: 12, textAlign: 'right' },
  links: { gap: spacing.sm },
});
