import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';
import {
  AskSuccessSchema,
  buildAbstentionResponse,
  validateAskRequest,
  verifyResponseCitations,
} from '../../src/features/assistant';

describe('Direct Practice & First Ramadan access', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens Practice and First Ramadan directly without unlocking any Journey stage', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open First Ramadan pathway directly from Journey without completing Stage 1
    await user.click(screen.getByRole('button', { name: /Open First Ramadan/i }));
    expect(screen.getByRole('heading', { name: /Practice & direct guides/i })).toBeInTheDocument();
    expect(
      screen.getByText('Practice guides awaiting qualified scholarly review'),
    ).toBeInTheDocument();

    // Enter Draft Review Sandbox directly from Practice
    await user.click(screen.getByRole('button', { name: /Open Draft Review Sandbox/i }));
    expect(screen.getByRole('heading', { name: 'Your First Ramadan Pathway' })).toBeInTheDocument();

    // Switch directly to Wudu and Two-Rakah Prayer Rehearsal tabs
    await user.click(screen.getByRole('tab', { name: 'Wudu' }));
    expect(
      screen.getByRole('heading', { name: 'Guided Wudu (Washing Before Prayer)' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/School-specific note:/i).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('tab', { name: 'Prayer Rehearsal' }));
    expect(screen.getByRole('heading', { name: 'Two-Rakah Prayer Rehearsal' })).toBeInTheDocument();

    // Mark a rehearsal step practiced and verify progress counter updates
    const practiceButtons = screen.getAllByRole('button', { name: 'Mark practiced' });
    await user.click(practiceButtons[0]!);
    expect(screen.getByText('1 of 4 practiced')).toBeInTheDocument();
  });
});

describe('Ask /api/ask contract validation & citation abstention', () => {
  it('validates bounded requests and rejects unknown keys or unpublished lessonIds', () => {
    const publishedLessons = new Set(['lesson-published-1']);

    const valid = validateAskRequest(
      { question: '  What is wudu?  ', lessonId: 'lesson-published-1' },
      publishedLessons,
    );
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.question).toBe('What is wudu?');
    }

    const empty = validateAskRequest({ question: '   ' }, publishedLessons);
    expect(empty.ok).toBe(false);

    const tooLong = validateAskRequest({ question: 'a'.repeat(1001) }, publishedLessons);
    expect(tooLong.ok).toBe(false);

    const unknownKeys = validateAskRequest(
      { question: 'What is wudu?', extraField: 'not-allowed' },
      publishedLessons,
    );
    expect(unknownKeys.ok).toBe(false);

    const draftLesson = validateAskRequest(
      { question: 'What is wudu?', lessonId: 'lesson-believe-who-is-allah' },
      publishedLessons,
    );
    expect(draftLesson.ok).toBe(false);
  });

  it('requires verified citations or abstains honestly', () => {
    const validAbstention = buildAbstentionResponse('Retrieval returned no verified sources.');
    expect(() => AskSuccessSchema.parse(validAbstention)).not.toThrow();

    expect(() =>
      AskSuccessSchema.parse({
        answer: 'Uncited claim',
        citations: [],
        uncertainty: null,
      }),
    ).toThrow(/Uncited answers must abstain/i);

    const unverifiedCheck = verifyResponseCitations(
      {
        answer: 'Answer text',
        citations: [{ sourceId: 'src-unknown', locator: '1:1', title: 'Test' }],
        uncertainty: null,
      },
      new Set(['src-verified-1']),
    );
    expect(unverifiedCheck.verified).toBe(false);
    expect(unverifiedCheck.abstention?.citations).toEqual([]);
  });
});
