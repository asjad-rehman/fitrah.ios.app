import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, Choice, Feedback, type ChoiceState } from '@/components/sabilo';
import type { Exercise } from '@/content/schema';

export function ExerciseView({ exercise, onComplete }: { exercise: Exercise; onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const isCorrect = submitted === exercise.correctOptionId;
  const result = submitted ? (isCorrect ? 'correct' : 'incorrect') : null;
  const feedback = exercise.options.find((o) => o.id === submitted)?.feedback;

  const stateFor = (id: string): ChoiceState => {
    if (submitted === id) return isCorrect ? 'correct' : 'incorrect';
    if (selected === id) return 'selected';
    return 'idle';
  };

  return (
    <form className="measure rise" onSubmit={(e) => { e.preventDefault(); if (selected) setSubmitted(selected); }}>
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Check your understanding</p>
      <fieldset className="mt-2">
        <legend className="font-display text-[1.7rem] leading-snug text-forest sm:text-[2rem]">{exercise.prompt}</legend>
        <p className="mt-2 text-muted">This checks the lesson, not you. Try as many times as you like.</p>
        <div className="mt-6 space-y-3">
          {exercise.options.map((o, i) => (
            <Choice key={o.id} index={i} name={exercise.id} value={o.id} label={o.label} checked={selected === o.id} state={stateFor(o.id)}
              disabled={isCorrect} onSelect={(v) => { setSelected(v); if (!isCorrect) setSubmitted(null); }} />
          ))}
        </div>
      </fieldset>
      <div className="mt-6"><Feedback result={result}>{feedback}</Feedback></div>
      <div className="mt-6 flex justify-end">
        {isCorrect ? (
          <Button onClick={onComplete} data-testid="button-finish-lesson">Finish lesson <ArrowRight aria-hidden className="size-4" /></Button>
        ) : (
          <Button type="submit" disabled={!selected || submitted === selected} data-testid="button-check-answer">Check answer</Button>
        )}
      </div>
    </form>
  );
}
