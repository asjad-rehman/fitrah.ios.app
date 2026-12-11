import type { Exercise } from './contracts';

/**
 * Exercise kinds used by the mobile lesson player. The shared contract only has
 * single-choice exercises; these extend it on the client. Each one belongs to a
 * lesson and is reachable only through that lesson, so the publication gate on the
 * lesson covers it too. Every kind explains why the answer is right.
 */
export type Activity =
  | {
      kind: 'choose';
      id: string;
      prompt: string;
      options: { id: string; label: string; hint?: string; feedback: string }[];
      answer: string;
      takeaway: string;
    }
  | {
      kind: 'match';
      id: string;
      prompt: string;
      pairs: { left: string; right: string }[];
      takeaway: string;
    }
  | { kind: 'order'; id: string; prompt: string; items: string[]; takeaway: string }
  | {
      kind: 'gap';
      id: string;
      prompt: string;
      before: string;
      after: string;
      options: string[];
      answer: string;
      takeaway: string;
    }
  | {
      kind: 'sort';
      id: string;
      prompt: string;
      bins: [string, string];
      items: { label: string; bin: 0 | 1; why: string }[];
      takeaway: string;
    }
  | {
      kind: 'spot';
      id: string;
      prompt: string;
      statements: { text: string; right: boolean; why: string }[];
      takeaway: string;
    };

export type ActivityKind = Activity['kind'];
export type Beat = { type: 'read'; step: number } | { type: 'do'; activity: Activity };

export function activityFromExercise(exercise: Exercise): Activity {
  return {
    kind: 'choose',
    id: exercise.id,
    prompt: exercise.prompt,
    options: exercise.options,
    answer: exercise.correctOptionId,
    takeaway: exercise.takeaway,
  };
}

/** Stable shuffle, so an exercise looks the same when someone comes back to it. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  // An order or match exercise must never open already solved.
  if (out.length > 1 && out.every((item, i) => item === items[i])) out.push(out.shift()!);
  return out;
}

/** Author mistakes that would make an exercise unfair or impossible. */
export function activityProblems(a: Activity): string[] {
  const problems: string[] = [];
  const unique = (list: string[]) => new Set(list).size === list.length;
  if (!a.prompt.trim() || !a.takeaway.trim()) problems.push('needs a prompt and a takeaway');
  switch (a.kind) {
    case 'choose':
      if (!a.options.some((o) => o.id === a.answer)) problems.push('answer is not an option');
      if (a.options.length < 2 || !unique(a.options.map((o) => o.label)))
        problems.push('needs two or more different options');
      break;
    case 'match':
      if (
        a.pairs.length < 3 ||
        !unique(a.pairs.map((p) => p.left)) ||
        !unique(a.pairs.map((p) => p.right))
      )
        problems.push('needs three or more different pairs');
      break;
    case 'order':
      if (a.items.length < 3 || !unique(a.items))
        problems.push('needs three or more different items');
      break;
    case 'gap':
      if (!a.options.includes(a.answer)) problems.push('answer is not an option');
      if (!unique(a.options)) problems.push('options repeat');
      break;
    case 'sort':
      if (!a.items.some((i) => i.bin === 0) || !a.items.some((i) => i.bin === 1))
        problems.push('both groups need an item');
      break;
    case 'spot':
      if (a.statements.filter((s) => s.right).length !== 1)
        problems.push('needs exactly one accurate statement');
      break;
  }
  return problems;
}
