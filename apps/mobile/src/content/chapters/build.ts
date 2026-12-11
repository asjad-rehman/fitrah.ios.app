import type { Activity, Beat } from '../activities';
import type { Exercise, Lesson, LessonStepItem } from '../contracts';

export interface Passage {
  label: string;
  arabic: string;
  english: string;
  /** The source record this passage comes from, when a chapter draws on several. */
  source?: string;
}
/** Marks a set of passages with the source record they come from. */
export const cited = <K extends string>(source: string, texts: Record<K, Passage>) =>
  Object.fromEntries(
    Object.entries<Passage>(texts).map(([key, text]) => [key, { ...text, source }]),
  ) as Record<K, Passage & { source: string }>;
export type Read = { title: string; body: string[]; passage?: Passage; note?: string };
type Choose = Extract<Activity, { kind: 'choose' }>;

/** A lesson as it is written: cards and exercises in the order they are played. */
export interface Draft {
  id: string;
  title: string;
  objective: string;
  play: (Read | Activity)[];
  /** Sources the lesson explains from without quoting them. */
  cites?: string[];
  reviewerNote?: string;
}

const isRead = (item: Read | Activity): item is Read => !('kind' in item);
const isChoose = (item: Read | Activity): item is Choose =>
  'kind' in item && item.kind === 'choose';

/** The first option written is the right one; the player shuffles them. */
export const choose = (
  id: string,
  prompt: string,
  takeaway: string,
  options: [label: string, feedback: string][],
): Choose => ({
  kind: 'choose',
  id,
  prompt,
  takeaway,
  answer: `${id}-0`,
  options: options.map(([label, feedback], i) => ({ id: `${id}-${i}`, label, feedback })),
});

/** Turns written drafts into contract lessons. The status is always draft: only a review can change it. */
export function buildChapter(
  drafts: Draft[],
  meta: { stageId: string; sourceIds: string[]; schoolScope: string; check: string },
): { lessons: Lesson[]; exercises: Exercise[]; beats: Record<string, Beat[]> } {
  const steps = (d: Draft): LessonStepItem[] =>
    d.play.filter(isRead).map((card, i) => ({
      id: `${d.id}-card-${i + 1}`,
      title: card.title,
      body: card.body,
      ...(card.passage
        ? {
            excerpt: {
              label: card.passage.label,
              arabic: card.passage.arabic,
              translation: card.passage.english,
            },
          }
        : {}),
      ...(card.note ? { schoolNote: card.note } : {}),
    }));

  const sources = (d: Draft): string[] => {
    const own = d.play.flatMap((item) =>
      isRead(item) && item.passage?.source ? [item.passage.source] : [],
    );
    const all = [...new Set([...own, ...(d.cites ?? [])])];
    return all.length ? all : meta.sourceIds;
  };

  return {
    lessons: drafts.map((d) => ({
      id: d.id,
      stageId: meta.stageId,
      slug: d.id,
      version: 1,
      status: 'draft',
      title: d.title,
      objective: d.objective,
      audience: ['explorer', 'new_muslim', 'returning'],
      locale: 'en',
      author: 'Sabilo draft, written with AI help',
      durationMinutes: Math.max(2, Math.round(d.play.length * 0.6)),
      schoolScope: meta.schoolScope,
      steps: steps(d),
      exerciseIds: d.play.filter(isChoose).map((a) => a.id),
      sourceIds: sources(d),
      review: {
        decision: 'pending',
        notes: `Needs a qualified scholar. ${meta.check}${d.reviewerNote ? ` ${d.reviewerNote}` : ''}`,
      },
    })),
    exercises: drafts.flatMap((d) =>
      d.play.filter(isChoose).map((a) => ({
        id: a.id,
        lessonId: d.id,
        type: 'single_choice' as const,
        prompt: a.prompt,
        options: a.options,
        correctOptionId: a.answer,
        takeaway: a.takeaway,
        sourceIds: sources(d),
      })),
    ),
    beats: Object.fromEntries(
      drafts.map((d) => {
        let step = -1;
        return [
          d.id,
          d.play.map((item): Beat =>
            isRead(item) ? { type: 'read', step: (step += 1) } : { type: 'do', activity: item },
          ),
        ];
      }),
    ),
  };
}
