import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Card,
  Choice,
  Dialog,
  Feedback,
  GuideStep,
  LessonStep,
  Navigation,
  Notice,
  Progress,
  SourceCitation,
} from '../../src/design/components';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Design system tokens contrast (WCAG 2.2 AA)', () => {
  it('meets >= 4.5:1 for all text tokens on canvas and surface', () => {
    expect(contrastRatio('#173D32', '#F8F5ED')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#1D2925', '#F8F5ED')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#52615B', '#F8F5ED')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#52615B', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#A4342A', '#F8F5ED')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#A4342A', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#6E4814', '#F7EFE2')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', '#173D32')).toBeGreaterThanOrEqual(4.5);
  });

  it('meets >= 3:1 for focus ring and UI accents', () => {
    expect(contrastRatio('#226BBD', '#F8F5ED')).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio('#226BBD', '#FFFFFF')).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio('#B17B32', '#F8F5ED')).toBeGreaterThanOrEqual(3.0);
  });
});

describe('Reusable design components', () => {
  it('renders Button loading and disabled states cleanly', () => {
    render(
      <Button loading disabled>
        Saving
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Saving' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders Progress with accessible valuenow and valuetext', () => {
    render(<Progress value={2} max={4} label="Lesson progress" />);
    const bar = screen.getByRole('progressbar', { name: 'Lesson progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
    expect(bar).toHaveAttribute('aria-valuetext', '2 of 4 (50%)');
  });

  it('renders Choice and calls onSelect with accessible pressed state', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Choice
        id="opt-a"
        indexLabel="A"
        label="First option"
        state="selected"
        onSelect={onSelect}
      />,
    );
    const btn = screen.getByRole('button', { name: /First option/i });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    await user.click(btn);
    expect(onSelect).toHaveBeenCalledWith('opt-a');
  });

  it('renders Feedback, Notice, SourceCitation, Card, LessonStep, and GuideStep', () => {
    render(
      <Card>
        <Notice tone="draft" title="Draft notice">
          Draft body
        </Notice>
        <LessonStep
          stepNumber={1}
          totalSteps={3}
          title="Sample step"
          body={['Explanation text.']}
          excerpt={{
            label: 'Arabic sample',
            arabic: 'بِسْمِ اللَّهِ',
            translation: 'In the name of God',
          }}
        />
        <GuideStep
          stepNumber={1}
          title="Intention"
          instruction="Begin calmly."
          schoolScope="General practice note."
          rehearsed
          onToggleRehearsed={() => {}}
        />
        <Feedback
          outcome="needs_review"
          title="Not quite"
          explanation="Here is a gentle clarification."
          takeaway="Review step 1."
        />
        <SourceCitation
          sourceType="editorial_placeholder"
          work="Editorial Draft Slot"
          locator="Pending scholarly verification"
          license="All rights reserved pending attribution"
          verificationStatus="pending_verification"
        />
      </Card>,
    );

    expect(screen.getByText('Draft notice')).toBeInTheDocument();
    expect(screen.getByText('بِسْمِ اللَّهِ')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('button', { name: 'Practiced' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen
        .getAllByRole('status')
        .some((el) => el.textContent?.includes('Here is a gentle clarification.')),
    ).toBe(true);
    expect(screen.getByText('Pending Source Verification')).toBeInTheDocument();
  });

  it('renders Navigation with aria-current on active destination', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Navigation active="practice" onNavigate={onNavigate} askAvailable={false} />);

    expect(screen.getByRole('button', { name: 'Practice' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await user.click(screen.getByRole('button', { name: 'Journey' }));
    expect(onNavigate).toHaveBeenCalledWith('journey');
  });

  it('closes Dialog on Escape key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Dialog open title="Example dialog" onClose={onClose}>
        <p>Dialog content</p>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Example dialog' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
