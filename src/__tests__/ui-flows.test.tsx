import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Route, Router } from 'wouter';
import { memoryLocation } from 'wouter/memory-location';
import { contentBundle, getExercise } from '@/content/fixtures';
import { AskView } from '@/features/assistant/AskView';
import { ExerciseView } from '@/features/lessons/ExerciseView';
import { PracticeGuideView } from '@/features/practice/PracticeGuideView';
import { PracticeHub } from '@/features/practice/PracticeHub';
import { ProgressProvider } from '@/features/progress/ProgressContext';
import { LessonStep } from '@/components/sabilo';

function renderWithRouter(ui: React.ReactElement, path = '/') {
  const { hook } = memoryLocation({ path, static: true });
  return render(
    <ProgressProvider>
      <Router hook={hook}>{ui}</Router>
    </ProgressProvider>,
  );
}

describe('Sabilo core interactive behaviors and honest states', () => {
  it('shows specific encouraging feedback on incorrect exercise answers and completes on correct answer', async () => {
    const user = userEvent.setup();
    const exercise = getExercise('ex-welcome-review-status');
    expect(exercise).toBeDefined();
    const onComplete = vi.fn();

    render(<ExerciseView exercise={exercise!} onComplete={onComplete} />);

    const submitBtn = screen.getByTestId('button-check-answer');
    expect(submitBtn).toBeDisabled();

    // Select an incorrect option first
    await user.click(screen.getByText(/the label is just a style choice/i));
    await user.click(submitBtn);
    expect(screen.getByText(/not quite\. the label reflects a real status/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Retry with the correct option
    await user.click(screen.getByText(/qualified reviewer has not yet checked it/i));
    await user.click(screen.getByTestId('button-check-answer'));
    expect(screen.getByText(/exactly\. the label means the review has not happened yet/i)).toBeInTheDocument();

    await user.click(screen.getByTestId('button-finish-lesson'));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('renders Arabic passages with lang="ar" and dir="rtl" without flipping English UI', () => {
    const fixtureLesson = contentBundle.lessons[0];
    const arabicStep = fixtureLesson.steps[2];
    render(<LessonStep step={arabicStep} index={2} total={3} showTransliteration={true} />);

    const arabicEl = screen.getByText('السَّلَامُ عَلَيْكُمْ');
    expect(arabicEl).toHaveAttribute('lang', 'ar');
    expect(arabicEl).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('As-salamu alaykum')).toBeInTheDocument();
    expect(screen.getByText(/Peace be upon you/)).toBeInTheDocument();
  });

  it('allows direct access to Practice and Wudu/Salah guides without completing any stages', () => {
    renderWithRouter(<PracticeHub />, '/practice');
    expect(screen.getByText(/practical guides, open to everyone/i)).toBeInTheDocument();
    expect(screen.getByTestId('card-guide-wudu')).toBeInTheDocument();
    expect(screen.getByTestId('card-guide-salah')).toBeInTheDocument();
    expect(screen.getByTestId('card-guide-ramadan')).toBeInTheDocument();
  });

  it('shows honest pending scholarly review notice on unreviewed practice guides instead of fabricated steps', () => {
    renderWithRouter(<Route path="/practice/:slug" component={PracticeGuideView} />, '/practice/wudu');
    expect(screen.getByRole('heading', { name: 'Wudu' })).toBeInTheDocument();
    expect(screen.getByTestId('notice-guide-unavailable-wudu')).toBeInTheDocument();
    expect(screen.getByText(/have not yet been approved by a qualified reviewer/i)).toBeInTheDocument();
  });

  it('shows an honest unavailable state for Ask with disabled input and links back to Journey and Practice', () => {
    renderWithRouter(<AskView />, '/ask');
    expect(screen.getByTestId('notice-ask-unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('input-ask-question')).toBeDisabled();
    expect(screen.getByTestId('button-ask-submit')).toBeDisabled();
    expect(screen.getByTestId('button-ask-journey')).toBeInTheDocument();
    expect(screen.getByTestId('button-ask-practice')).toBeInTheDocument();
  });
});
