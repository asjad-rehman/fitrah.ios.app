import { forwardRef } from 'react';
import type { LessonStepContent } from '@/content/schema';
import { getSource } from '@/content/fixtures';
import { SourceCitation } from './SourceCitation';

export const LessonStep = forwardRef<HTMLHeadingElement, { step: LessonStepContent; index: number; total: number; showTransliteration: boolean }>(
  function LessonStep({ step, index, total, showTransliteration }, ref) {
    return (
      <article className="measure rise" data-testid={'lesson-step-' + step.id}>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Step {index + 1} of {total}</p>
        <h2 ref={ref} tabIndex={-1} className="mt-2 font-display text-[1.9rem] leading-tight text-forest sm:text-[2.3rem] focus:outline-none focus-visible:outline-3">{step.title}</h2>
        <div className="mt-6 space-y-4 text-[1.0625rem] leading-[1.7] text-ink">
          {step.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {step.arabic && (
          <section aria-label={step.arabic.label} className="mt-8 overflow-hidden rounded-card border border-border bg-surface">
            <div className="lattice border-b border-border px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">{step.arabic.label}</div>
            <div className="space-y-4 p-5 sm:p-7">
              <p lang="ar" dir="rtl" className="text-right font-arabic text-[2.1rem] leading-[1.9] text-forest sm:text-[2.6rem]" data-testid="text-arabic-passage">{step.arabic.text}</p>
              {showTransliteration && (
                <p className="italic text-ink" data-testid="text-transliteration"><span className="sr-only">Transliteration: </span>{step.arabic.transliteration}</p>
              )}
              <p className="text-ink"><span className="font-semibold text-muted">Meaning: </span>“{step.arabic.translation}”</p>
              <SourceCitation source={getSource(step.arabic.sourceId)} />
            </div>
          </section>
        )}
      </article>
    );
  },
);
