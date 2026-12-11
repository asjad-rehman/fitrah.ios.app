import { useState } from 'react';
import { Cloud, Trash2 } from 'lucide-react';
import { Button, Card, Dialog, DialogClose, Notice, Progress, cn } from '@/components/sabilo';
import { useProgress } from './ProgressContext';
import { previewLessons } from '@/content/fixtures';
import { startingOptions } from '@/features/onboarding/OnboardingView';

function Toggle({ id, label, description, checked, onChange }: { id: string; label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p id={id + '-label'} className="font-semibold text-ink">{label}</p>
        <p id={id + '-desc'} className="text-sm text-muted">{description}</p>
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id + '-label'} aria-describedby={id + '-desc'} onClick={() => onChange(!checked)} data-testid={'toggle-' + id}
        className="inline-flex min-h-11 min-w-16 shrink-0 items-center justify-center">
        <span className={cn('relative inline-flex h-7 w-12 items-center rounded-full border-2 transition-colors', checked ? 'border-forest bg-forest' : 'border-muted bg-surface')}>
          <span className={cn('absolute size-5 rounded-full transition-transform', checked ? 'translate-x-[22px] bg-canvas' : 'translate-x-[2px] bg-muted')} />
        </span>
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

export function ProfileView() {
  const { state, updatePreferences, setStartingPoint, resetAll, getCompletion } = useProgress();
  const [open, setOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const p = state.preferences;
  const done = previewLessons.filter((l) => getCompletion(l.id, l.version)).length;
  const inProgress = Object.keys(state.inProgressStep).length;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="rise">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Profile</p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-tight text-forest">Your preferences</h1>
        <p className="mt-2 text-ink">Everything here is stored only in this browser.</p>
      </header>

      <Notice tone="info" title="Account sync is not configured yet">
        <span className="inline-flex items-center gap-1.5"><Cloud aria-hidden className="size-4" /> Progress is saved on this device only.</span> Clearing browser data will remove it.
      </Notice>

      <Card>
        <h2 className="font-display text-xl text-forest">Reading</h2>
        <fieldset className="mt-4">
          <legend className="font-semibold text-ink">Text size</legend>
          <div className="mt-2 inline-flex rounded-control border border-border bg-canvas p-1">
            {(['default', 'large'] as const).map((s) => (
              <label key={s} className={cn('flex min-h-11 cursor-pointer items-center rounded-[9px] px-5 font-medium capitalize has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus',
                p.textSize === s ? 'bg-forest text-canvas' : 'text-ink hover:bg-sage')} data-testid={'option-text-' + s}>
                <input type="radio" name="text-size" className="sr-only" checked={p.textSize === s} onChange={() => updatePreferences({ textSize: s })} />
                {s}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-2 divide-y divide-border">
          <Toggle id="transliteration" label="Show transliteration" description="Latin-letter pronunciation under Arabic text." checked={p.showTransliteration} onChange={(v) => updatePreferences({ showTransliteration: v })} />
          <Toggle id="motion" label="Reduce motion" description="Turn off page and progress animations." checked={p.reduceMotion} onChange={(v) => updatePreferences({ reduceMotion: v })} />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-xl text-forest">Starting focus</h2>
        <fieldset className="mt-3">
          <legend className="sr-only">Starting focus</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {startingOptions.map((o) => (
              <label key={o.id} data-testid={'option-focus-' + o.id}
                className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-control border-2 px-4 py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus',
                  state.startingPoint === o.id ? 'border-forest bg-sage' : 'border-border hover:border-forest/40')}>
                <input type="radio" name="focus" className="sr-only" checked={state.startingPoint === o.id} onChange={() => setStartingPoint(o.id)} />
                <span aria-hidden className={cn('size-4 shrink-0 rounded-full border-2', state.startingPoint === o.id ? 'border-forest bg-forest' : 'border-muted')} />
                <span className="text-ink">{o.title}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card>
        <h2 className="font-display text-xl text-forest">Progress on this device</h2>
        <Progress className="mt-4" label="Preview lessons completed" value={done} max={previewLessons.length} />
        <p className="mt-3 text-sm text-muted" data-testid="text-in-progress">{inProgress === 0 ? 'No lessons in progress.' : inProgress + ' lesson' + (inProgress > 1 ? 's' : '') + ' in progress.'}</p>
        <div aria-live="polite">{resetDone && <p className="mt-3 font-semibold text-forest" data-testid="status-reset">Local progress cleared.</p>}</div>
        <Button variant="secondary" className="mt-5 border-error/40 text-error hover:border-error hover:bg-surface" onClick={() => { setResetDone(false); setOpen(true); }} data-testid="button-reset-progress">
          <Trash2 aria-hidden className="size-4" /> Reset local progress
        </Button>
      </Card>

      <Dialog open={open} onOpenChange={setOpen} title="Reset local progress?" description="This clears completed lessons, saved positions, and your starting focus on this device. Your display preferences stay. This cannot be undone.">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <DialogClose asChild><Button variant="secondary" data-testid="button-cancel-reset">Keep my progress</Button></DialogClose>
          <Button className="bg-error hover:bg-error/90" onClick={() => { resetAll(); setOpen(false); setResetDone(true); }} data-testid="button-confirm-reset">Reset progress</Button>
        </div>
      </Dialog>
    </div>
  );
}
