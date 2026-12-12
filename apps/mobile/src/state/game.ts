import { CHAPTERS, type HostName, type Unit } from '../content/world';
import { computeLearningSummary } from './milestones';
import type { GuestProgressStore } from './storage';

/**
 * Game rules. Rewards are for learning only: nothing here reads Practice rehearsal,
 * worship or giving. Nothing earned is ever removed, and no rule depends on how long
 * someone was away. See docs/GAME_PLAN.md.
 */
export const GAME_STORAGE_KEY = 'sabilo.mobile.game.v1';

export interface GameState {
  schemaVersion: 1;
  /** Days with learning. Counts up and never resets. */
  days: { count: number; last: string | null };
  /** Every bonus, by a unique event id, so replaying an event cannot pay twice. */
  ledger: Record<string, number>;
  today: { date: string; counts: Partial<Record<Counter, number>> };
  week: { id: string; lessons: number };
  openedChests: string[];
  reviewedOn: Record<string, string>;
  outfits: Partial<Record<HostName, string>>;
  /** Who walks with the learner. Takes Fanoos's place wherever he guides. Fanoos if unset. */
  guide?: HostName;
}

export type Counter = 'lesson' | 'right' | 'review' | 'source' | 'card';
export type GameEvent =
  | { type: 'lesson'; lessonId: string }
  | { type: 'right' | 'source' | 'card' }
  | { type: 'review'; lessonIds: string[] };

export interface Quest {
  id: string;
  title: string;
  counter: Counter;
  target: number;
  sparks: number;
  host: HostName;
}

const DAILY: Quest[] = [
  {
    id: 'lesson',
    title: 'Finish a lesson',
    counter: 'lesson',
    target: 1,
    sparks: 15,
    host: 'fanoos',
  },
  {
    id: 'right',
    title: 'Get 5 answers right',
    counter: 'right',
    target: 5,
    sparks: 10,
    host: 'nahla',
  },
  {
    id: 'review',
    title: 'Do a review round',
    counter: 'review',
    target: 1,
    sparks: 15,
    host: 'nahla',
  },
  {
    id: 'source',
    title: 'Look up a source',
    counter: 'source',
    target: 1,
    sparks: 5,
    host: 'jamal',
  },
  {
    id: 'card',
    title: 'Read 4 lesson cards',
    counter: 'card',
    target: 4,
    sparks: 5,
    host: 'mishmish',
  },
];
export const WEEKLY = { title: 'Finish 3 lessons this week', target: 3, sparks: 40 } as const;

export const LEVELS = [
  { name: 'Packing', at: 0 },
  { name: 'First steps', at: 30 },
  { name: 'Oasis', at: 90 },
  { name: 'Caravan', at: 180 },
  { name: 'Open desert', at: 300 },
  { name: 'Mountain pass', at: 460 },
  { name: 'Harbour', at: 660 },
  { name: 'Old city', at: 900 },
  { name: 'Far shore', at: 1200 },
  { name: 'Lighthouse', at: 1600 },
  { name: 'Island', at: 2100 },
  { name: 'Home again', at: 2700 },
] as const;

export interface Outfit {
  id: string;
  character: HostName;
  name: string;
  fill: string;
  edge: string;
}
export const OUTFITS: Outfit[] = [
  { id: 'fanoos-coral', character: 'fanoos', name: 'Sunset cap', fill: '#E4604A', edge: '#A63A28' },
  {
    id: 'jamal-night',
    character: 'jamal',
    name: 'Night-sky blanket',
    fill: '#4B35A8',
    edge: '#2E1F73',
  },
  {
    id: 'mishmish-gold',
    character: 'mishmish',
    name: 'Golden scarf',
    fill: '#E0A010',
    edge: '#9A6A00',
  },
  {
    id: 'nahla-water',
    character: 'nahla',
    name: 'Sea-blue glasses',
    fill: '#1670B0',
    edge: '#0E4F7E',
  },
  {
    id: 'mishmish-rose',
    character: 'mishmish',
    name: 'Rose scarf',
    fill: '#D6456B',
    edge: '#9A2445',
  },
  {
    id: 'fanoos-night',
    character: 'fanoos',
    name: 'Midnight cap',
    fill: '#4B35A8',
    edge: '#2E1F73',
  },
  {
    id: 'jamal-sea',
    character: 'jamal',
    name: 'Sea-green blanket',
    fill: '#12997D',
    edge: '#075445',
  },
  {
    id: 'nahla-coral',
    character: 'nahla',
    name: 'Coral glasses',
    fill: '#C8442E',
    edge: '#932E1E',
  },
  { id: 'jamal-dawn', character: 'jamal', name: 'Dawn blanket', fill: '#F2683C', edge: '#A63A28' },
  { id: 'fanoos-sea', character: 'fanoos', name: 'Deep-sea cap', fill: '#1670B0', edge: '#0E4F7E' },
];

const pad = (n: number) => String(n).padStart(2, '0');
export const dayId = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Weeks are named by their Monday, in the learner's own time zone. */
export function weekId(d: Date): string {
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return dayId(monday);
}

export function emptyGame(now: Date): GameState {
  return {
    schemaVersion: 1,
    days: { count: 0, last: null },
    ledger: {},
    today: { date: dayId(now), counts: {} },
    week: { id: weekId(now), lessons: 0 },
    openedChests: [],
    reviewedOn: {},
    outfits: {},
  };
}

/** Rolls the day and week forward. Unfinished quests simply clear. */
export function rollOver(state: GameState, now: Date): GameState {
  const date = dayId(now);
  const week = weekId(now);
  if (state.today.date === date && state.week.id === week) return state;
  return {
    ...state,
    today: state.today.date === date ? state.today : { date, counts: {} },
    week: state.week.id === week ? state.week : { id: week, lessons: 0 },
  };
}

export function questsFor(date: string): Quest[] {
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // "Finish a lesson" is always offered; the other two rotate.
  const rest = DAILY.slice(1);
  const a = h % rest.length;
  const b = (a + 1 + ((h >> 3) % (rest.length - 1))) % rest.length;
  return [DAILY[0]!, rest[a]!, rest[b]!];
}

export function applyEvent(before: GameState, event: GameEvent, now: Date): GameState {
  const state = rollOver(before, now);
  const date = state.today.date;
  const counts = { ...state.today.counts, [event.type]: (state.today.counts[event.type] ?? 0) + 1 };
  const ledger = { ...state.ledger };
  const week =
    event.type === 'lesson' ? { ...state.week, lessons: state.week.lessons + 1 } : state.week;

  for (const quest of questsFor(date)) {
    if ((counts[quest.counter] ?? 0) >= quest.target)
      ledger[`quest:${date}:${quest.id}`] ??= quest.sparks;
  }
  if (week.lessons >= WEEKLY.target) ledger[`week:${week.id}`] ??= WEEKLY.sparks;
  const reviewedOn = { ...state.reviewedOn };
  if (event.type === 'review') {
    ledger[`review:${date}`] ??= 10;
    for (const id of event.lessonIds) reviewedOn[id] = date;
  }
  const learned = event.type === 'lesson' || event.type === 'review';
  const days =
    learned && state.days.last !== date ? { count: state.days.count + 1, last: date } : state.days;
  return { ...state, today: { date, counts }, week, ledger, reviewedOn, days };
}

export const chestReady = (unit: Unit, guest: GuestProgressStore) =>
  Boolean(unit.chest) &&
  unit.lessonIds.length > 0 &&
  unit.lessonIds.every((id) =>
    guest.records.some((r) => r.lessonId === id && r.status === 'completed'),
  );

export function openChest(state: GameState, unit: Unit, guest: GuestProgressStore): GameState {
  if (!unit.chest || !chestReady(unit, guest) || state.openedChests.includes(unit.id)) return state;
  return {
    ...state,
    openedChests: [...state.openedChests, unit.id],
    ledger: { ...state.ledger, [`chest:${unit.id}`]: unit.chest.sparks },
  };
}

export function ownedOutfits(state: GameState): Outfit[] {
  const won = CHAPTERS.flatMap((c) => c.units)
    .filter((u) => state.openedChests.includes(u.id))
    .map((u) => u.chest?.outfitId);
  return OUTFITS.filter((o) => won.includes(o.id));
}

export const GUIDES: HostName[] = ['fanoos', 'jamal', 'mishmish', 'nahla', 'nuqta'];
export const guideOf = (state: GameState): HostName => state.guide ?? 'fanoos';
/** Fanoos is the default guide; whoever the learner picks stands in for him. */
export const hostFor = (state: GameState, host: HostName): HostName =>
  host === 'fanoos' ? guideOf(state) : host;
export function chooseGuide(state: GameState, guide: HostName): GameState {
  if (!GUIDES.includes(guide) || guideOf(state) === guide) return state;
  return { ...state, guide };
}

/** Wears an outfit, or takes it off when it is already on. */
export function wear(state: GameState, outfitId: string): GameState {
  const outfit = ownedOutfits(state).find((o) => o.id === outfitId);
  if (!outfit) return state;
  const on = state.outfits[outfit.character] === outfit.id;
  return {
    ...state,
    outfits: { ...state.outfits, [outfit.character]: on ? undefined : outfit.id },
  };
}

export function sparkTotal(state: GameState, guest: GuestProgressStore): number {
  return (
    computeLearningSummary(guest).sparks + Object.values(state.ledger).reduce((a, b) => a + b, 0)
  );
}

export function levelFor(sparks: number) {
  let index = 0;
  LEVELS.forEach((level, i) => {
    if (sparks >= level.at) index = i;
  });
  const level = LEVELS[index]!;
  const next = LEVELS[index + 1];
  return {
    number: index + 1,
    name: level.name,
    next: next?.name ?? null,
    toNext: next ? next.at - sparks : 0,
    progress: next ? (sparks - level.at) / (next.at - level.at) : 1,
  };
}

/** Reads saved state, dropping anything malformed rather than failing to start. */
export function parseGame(raw: string | null, now: Date): GameState {
  const fresh = emptyGame(now);
  if (!raw) return fresh;
  try {
    const v = JSON.parse(raw) as Partial<GameState> | null;
    if (!v || typeof v !== 'object' || v.schemaVersion !== 1) return fresh;
    const ledger = Object.fromEntries(
      Object.entries(v.ledger ?? {}).filter(([, n]) => Number.isFinite(n) && (n as number) >= 0),
    );
    const strings = (x: unknown) =>
      Array.isArray(x) ? x.filter((s) => typeof s === 'string') : [];
    const count = Number(v.days?.count);
    return rollOver(
      {
        schemaVersion: 1,
        days: {
          count: Number.isInteger(count) && count >= 0 ? count : 0,
          last: typeof v.days?.last === 'string' ? v.days.last : null,
        },
        ledger,
        today:
          typeof v.today?.date === 'string'
            ? { date: v.today.date, counts: v.today.counts ?? {} }
            : fresh.today,
        week:
          typeof v.week?.id === 'string'
            ? { id: v.week.id, lessons: Number(v.week.lessons) || 0 }
            : fresh.week,
        openedChests: strings(v.openedChests),
        reviewedOn: v.reviewedOn && typeof v.reviewedOn === 'object' ? v.reviewedOn : {},
        outfits: v.outfits && typeof v.outfits === 'object' ? v.outfits : {},
        ...(GUIDES.includes(v.guide as HostName) ? { guide: v.guide } : {}),
      },
      now,
    );
  } catch {
    return fresh;
  }
}
