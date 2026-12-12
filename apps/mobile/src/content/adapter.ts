import { activityFromExercise, type Beat } from './activities';
import { beliefBeats } from './chapters/belief';
import { everydayBeats } from './chapters/everyday';
import { moralsBeats } from './chapters/morals';
import { obligationsBeats } from './chapters/obligations';
import { prophetBeats } from './chapters/prophet';
import { quranBeats } from './chapters/quran';

import {
  CONTRACT_VERSION,
  indexCatalogResponse,
  validateApiErrorResponse,
  validatePublishedCatalogResponse as sharedValidatePublishedCatalogResponse,
  type ApiErrorResponse,
  type Exercise,
  type Guide,
  type Lesson,
  type PublishedCatalogResponse,
  type SourceRecord,
} from './contracts';
import { draftCatalog } from './fixtures/draftCurriculum';
import {
  getDraftSandboxCatalog,
  getPublishedCatalog,
  type PublishedCatalogView,
} from './publicationGate';

export { CONTRACT_VERSION, type PublishedCatalogResponse };

/**
 * Validates an incoming PublishedCatalogResponse at the mobile adapter boundary
 * using the shared @sabilo/contracts runtime validator.
 */
export function validatePublishedCatalogResponse(raw: unknown):
  | {
      ok: true;
      data: PublishedCatalogView;
      response: PublishedCatalogResponse;
      meta: Pick<
        PublishedCatalogResponse,
        'contractVersion' | 'generatedAt' | 'publicationGateStatus'
      >;
    }
  | { ok: false; message: string } {
  const result = sharedValidatePublishedCatalogResponse(raw);
  if (!result.ok) {
    return {
      ok: false,
      message: result.issues.map((i) => `${i.path}: ${i.message}`).join(' | '),
    };
  }
  return {
    ok: true,
    data: indexCatalogResponse(result.data),
    response: result.data,
    meta: {
      contractVersion: result.data.contractVersion,
      generatedAt: result.data.generatedAt,
      publicationGateStatus: result.data.publicationGateStatus,
    },
  };
}

/**
 * Validates an API error payload at the mobile adapter boundary using the shared
 * @sabilo/contracts runtime validator.
 */
export function validateAdapterErrorPayload(
  raw: unknown,
): { ok: true; data: ApiErrorResponse } | { ok: false; message: string } {
  const result = validateApiErrorResponse(raw);
  if (!result.ok) {
    return {
      ok: false,
      message: result.issues.map((i) => `${i.path}: ${i.message}`).join(' | '),
    };
  }
  return { ok: true, data: result.data };
}

/**
 * Mobile content adapter backed by @sabilo/contracts.
 * Serves offline guest experience using the shared draft fixtures behind the strict
 * publication gate, while validating any future remote catalog/error payloads with
 * the shared runtime validators.
 */
export interface ContentAdapter {
  readonly mode: 'shared_contracts_offline_adapter';
  readonly contractVersion: typeof CONTRACT_VERSION;
  getCatalog(options: { includeDraftSandbox: boolean }): PublishedCatalogView;
  getLessonBySlug(slug: string, options: { includeDraftSandbox: boolean }): Lesson | undefined;
  getGuideBySlug(slug: string, options: { includeDraftSandbox: boolean }): Guide | undefined;
  getExerciseById(id: string, options: { includeDraftSandbox: boolean }): Exercise | undefined;
  getSourcesByIds(ids: string[], options: { includeDraftSandbox: boolean }): SourceRecord[];
  /** The cards and exercises of a lesson, in playing order. Empty if it is not visible. */
  getBeats(lesson: Lesson, options: { includeDraftSandbox: boolean }): Beat[];
  getPublishedCount(): { lessons: number; guides: number };
}

/** Playing order for every lesson written for the app, by lesson id. */
export const WRITTEN_BEATS: Record<string, Beat[]> = {
  ...beliefBeats,
  ...moralsBeats,
  ...obligationsBeats,
  ...prophetBeats,
  ...quranBeats,
  ...everydayBeats,
};

const publishedProjection = getPublishedCatalog(draftCatalog);
const sandboxProjection = getDraftSandboxCatalog(draftCatalog);

export const mobileContentAdapter: ContentAdapter = {
  mode: 'shared_contracts_offline_adapter',
  contractVersion: CONTRACT_VERSION,

  getCatalog({ includeDraftSandbox }) {
    return includeDraftSandbox ? sandboxProjection : publishedProjection;
  },

  getLessonBySlug(slug, { includeDraftSandbox }) {
    const view = includeDraftSandbox ? sandboxProjection : publishedProjection;
    return view.lessons.find((l) => l.slug === slug);
  },

  getGuideBySlug(slug, { includeDraftSandbox }) {
    const view = includeDraftSandbox ? sandboxProjection : publishedProjection;
    return view.guides.find((g) => g.slug === slug);
  },

  getExerciseById(id, { includeDraftSandbox }) {
    const view = includeDraftSandbox ? sandboxProjection : publishedProjection;
    return view.exercisesById.get(id);
  },

  getSourcesByIds(ids, { includeDraftSandbox }) {
    const view = includeDraftSandbox ? sandboxProjection : publishedProjection;
    return ids
      .map((id) => view.sourcesById.get(id))
      .filter((s): s is SourceRecord => s !== undefined);
  },

  getBeats(lesson, options) {
    if (!this.getLessonBySlug(lesson.slug, options)) return [];
    const written = WRITTEN_BEATS[lesson.id];
    if (written) return written;
    return [
      ...lesson.steps.map((_, step): Beat => ({ type: 'read', step })),
      ...lesson.exerciseIds.flatMap((id): Beat[] => {
        const exercise = this.getExerciseById(id, options);
        return exercise ? [{ type: 'do', activity: activityFromExercise(exercise) }] : [];
      }),
    ];
  },

  getPublishedCount() {
    return {
      lessons: publishedProjection.lessons.length,
      guides: publishedProjection.guides.length,
    };
  },
};

/** Planned direct-access guide metadata shown even when 0 guides are published. */
export const PLANNED_PRACTICE_PATHWAYS = [
  {
    slug: 'guided-wudu',
    category: 'wudu' as const,
    title: 'Guided Wudu',
    summary: 'Every movement of the wash before prayer, shown for the school you choose.',
    sectionCount: 10,
  },
  {
    slug: 'two-rakah-rehearsal',
    category: 'salah' as const,
    title: 'Two-Rakah Prayer Rehearsal',
    summary: 'Every position of a two-unit prayer, shown for the school you choose.',
    sectionCount: 11,
  },
  {
    slug: 'first-ramadan',
    category: 'ramadan' as const,
    title: 'Your First Ramadan Pathway',
    summary: 'Suhoor, daytime fasting, Iftar, and compassion-centered health exemptions.',
    sectionCount: 3,
  },
] as const;

/** The same worship, when water, health, a journey or socks change it. */
export const CHANGED_PRACTICE_PATHWAYS = [
  {
    slug: 'when-you-cannot-use-water',
    cover: 'earth' as const,
    category: 'wudu' as const,
    title: 'When You Cannot Use Water',
    summary: 'Tayammum with clean earth, and wiping over a cast or bandage.',
    sectionCount: 6,
  },
  {
    slug: 'praying-when-ill',
    cover: 'bed' as const,
    category: 'salah' as const,
    title: 'Praying When You Are Ill',
    summary: 'Sitting, leaning or lying down, shown for the school you choose.',
    sectionCount: 6,
  },
  {
    slug: 'praying-when-travelling',
    cover: 'road' as const,
    category: 'salah' as const,
    title: 'Praying When You Travel',
    summary: 'Which prayers get shorter, when it starts and when it ends.',
    sectionCount: 5,
  },
  {
    slug: 'wiping-over-socks',
    cover: 'socks' as const,
    category: 'wudu' as const,
    title: 'Wiping Over Socks',
    summary: 'Wipe over leather socks instead of washing your feet, and know when it ends.',
    sectionCount: 5,
  },
] as const;
