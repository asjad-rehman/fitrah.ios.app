import { MessageCircleQuestion, Send } from 'lucide-react';
import { Button, Card, LinkButton, Notice } from '@/components/sabilo';

export function AskView() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="rise">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Ask</p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-tight text-forest">Questions deserve real sources.</h1>
        <p className="measure mt-3 text-lg text-ink">
          Sabilo plans an assistant that answers only from verified sources and says so when it cannot. It is not set up yet, so we’d rather say nothing than make something up.
        </p>
      </header>
      <Notice tone="info" title="The source-grounded assistant is not configured" data-testid="notice-ask-unavailable">
        No answers are generated here. When it arrives, every answer will cite reviewed sources, and personal questions about health, family, or legal matters will be pointed to a qualified scholar or professional.
      </Notice>
      <Card tone="parchment">
        <label htmlFor="ask-preview" className="flex items-center gap-2 font-semibold text-forest">
          <MessageCircleQuestion aria-hidden className="size-5" /> Your question
        </label>
        <textarea id="ask-preview" disabled aria-describedby="ask-disabled-reason" rows={3} placeholder="For example: what is wudu?"
          className="mt-3 w-full resize-none rounded-control border border-border bg-surface/60 p-3 text-base text-muted placeholder:text-muted" data-testid="input-ask-question" />
        <p id="ask-disabled-reason" className="mt-2 text-sm text-ink">Disabled: the assistant is not configured, so there is nothing to send a question to.</p>
        <div className="mt-4 flex justify-end">
          <Button disabled data-testid="button-ask-submit"><Send aria-hidden className="size-4" /> Ask</Button>
        </div>
      </Card>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/" data-testid="button-ask-journey">Continue your Journey</LinkButton>
        <LinkButton href="/practice" variant="secondary" data-testid="button-ask-practice">Open Practice</LinkButton>
      </div>
    </div>
  );
}
