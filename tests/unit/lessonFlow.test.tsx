import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';

describe('Guest onboarding, publication gate & lesson flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('welcomes guest without religious declaration and keeps drafts out of public view by default', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Choose a gentle starting point')).toBeInTheDocument();
    expect(
      screen.getByText('Authoritative lessons awaiting qualified human review'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start lesson/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Exploring & curious/i }));
    expect(screen.getByText(/Current focus:/i).parentElement).toHaveTextContent(
      'Current focus: Exploring & curious',
    );
  });

  it('completes the draft sandbox lesson flow with gentle corrective feedback and source records', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Open Draft Review Sandbox/i }));
    expect(
      screen.getByText(/Draft Review Sandbox active — unreviewed fixtures only/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Start lesson/i }));
    expect(
      screen.getByText('Unreviewed Draft Fixture — Not Published Guidance'),
    ).toBeInTheDocument();
    expect(screen.getByText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')).toHaveAttribute('dir', 'rtl');

    // Step 1 -> Step 2 -> Step 3 -> Exercise
    await user.click(screen.getByRole('button', { name: /Next step/i }));
    expect(screen.getByRole('heading', { name: 'Mercy at the center' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next step/i }));
    expect(
      screen.getByRole('heading', { name: 'Direct connection without intermediaries' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continue to check/i }));

    // Choose incorrect option first to verify constructive non-shaming feedback
    await user.click(
      screen.getByRole('button', { name: /Memorizing all technical terms before starting/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Check understanding' }));
    expect(screen.getByText('Let’s revisit that together')).toBeInTheDocument();
    expect(screen.getByText(/Not quite—there is no requirement/i)).toBeInTheDocument();

    // Retry with the correct answer
    await user.click(screen.getByRole('button', { name: 'Try another answer' }));
    await user.click(screen.getByRole('button', { name: /Compassion and mercy/i }));
    await user.click(screen.getByRole('button', { name: 'Check understanding' }));

    expect(screen.getByText('Clear understanding')).toBeInTheDocument();
    expect(screen.getByText('Lesson saved to this device')).toBeInTheDocument();
    expect(screen.getByText('Pending Source Verification')).toBeInTheDocument();
  });
});
