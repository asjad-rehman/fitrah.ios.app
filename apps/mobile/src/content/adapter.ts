import { draftCatalog } from './fixtures/draftCurriculum';
import {
  getDraftSandboxCatalog,
  getPublishedCatalog,
  parseAndValidateCatalog,
  type PublishedCatalogView,
} from './publicationGate';
import type { Exercise, Guide, Lesson, SourceRecord, Stage } from './schema';
import { validateApiErrorResponse, type ApiErrorResponse } from '../features/assistant/contract';

export const CONTRACT_VERSION = '1.0.0' as const;

/** Shared contract shape from packages/contracts (PublishedCatalogResponse). */
export interface PublishedCatalogResponse {
  contractVersion: typeof CONTRACT_VERSION;
  generatedAt: string;
  publicationGateStatus: 'active_empty' | 'published_available';
  stages: Stage[];
  lessons: Lesson[];
  guides: Guide[];
  exercises: Exercise[];
  sources: SourceRecord[];
}

/**
 * Validates an incoming PublishedCatalogResponse at the mobile adapter boundary,
 * rejecting malformed shapes, wrong contract versions, or unreviewed items claiming
 * to be published.
 */
export function validatePublishedCatalogResponse(
  raw: unknown,
): { ok: true; data: PublishedCatalogView; meta: Pick<PublishedCatalogResponse, 'contractVersion' | 'generatedAt' | 'publicationGateStatus'> } | { ok: false; message: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, message: 'Catalog response must be an object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.contractVersion !== CONTRACT_VERSION) {
    return {
      ok: false,
      message: `Unsupported contractVersion "${String(obj.contractVersion)}"; expected "${CONTRACT_VERSION}".`,
    };
  }
  if (typeof obj.generatedAt !== 'string' || Number.isNaN(Date.parse(obj.generatedAt))) {
    return { ok: false, message: 'Catalog response generatedAt must be an ISO timestamp.' };
  }
  if (
    obj.publicationGateStatus !== 'active_empty' &&
    obj.publicationGateStatus !== 'published_available'
  ) {
    return { ok: false, message: 'Catalog response publicationGateStatus is invalid.' };
  }

  try {
    const validated = parseAndValidateCatalog({
      stages: obj.stages,
      lessons: obj.lessons,
      guides: obj.guides,
      exercises: obj.exercises,
      sources: obj.sources,
    });
    const published = getPublishedCatalog(validated);
    if (
      published.lessons.length !== validated.lessons.length ||
      published.guides.length !== validated.guides.length
    ) {
      return {
        ok: false,
        message: 'Catalog response contained unreviewed or non-published items.',
      };
    }
    return {
      ok: true,
      data: published,
      meta: {
        contractVersion: CONTRACT_VERSION,
        generatedAt: obj.generatedAt,
        publicationGateStatus: obj.publicationGateStatus,
      },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Invalid catalog response payload.',
    };
  }
}

export function validateAdapterErrorPayload(
  raw: unknown,
): { ok: true; data: ApiErrorResponse } | { ok: false; message: string } {
  return validateApiErrorResponse(raw);
}

/**
 * Isolated mobile content adapter boundary.
 *
 * Today this serves contract-shaped local fixtures offline without any network dependency.
 * Once Antigravity's audited shared-contract package (PR #13) merges to main, only this
 * adapter swaps its backing import while all screens remain unchanged.
 */
export interface ContentAdapter {
  readonly mode: 'local_fixture_adapter';
  readonly contractVersion: typeof CONTRACT_VERSION;
  getCatalog(options: { includeDraftSandbox: boolean }): PublishedCatalogView;
  getLessonBySlug(slug: string, options: { includeDraftSandbox: boolean }): Lesson | undefined;
  getGuideBySlug(slug: string, options: { includeDraftSandbox: boolean }): Guide | undefined;
  getExerciseById(id: string, options: { includeDraftSandbox: boolean }): Exercise | undefined;
  getSourcesByIds(ids: string[], options: { includeDraftSandbox: boolean }): SourceRecord[];
  getPublishedCount(): { lessons: number; guides: number };
}

const publishedProjection = getPublishedCatalog(draftCatalog);
const sandboxProjection = getDraftSandboxCatalog(draftCatalog);

export const mobileContentAdapter: ContentAdapter = {
  mode: 'local_fixture_adapter',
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
    summary: 'Step-by-step washing before prayer, noting where schools of thought differ.',
    sectionCount: 4,
  },
  {
    slug: 'two-rakah-rehearsal',
    category: 'salah' as const,
    title: 'Two-Rakah Prayer Rehearsal',
    summary: 'Calm rehearsal of prayer postures, recitation rhythm, and concluding Salam.',
    sectionCount: 4,
  },
  {
    slug: 'first-ramadan',
    category: 'ramadan' as const,
    title: 'Your First Ramadan Pathway',
    summary: 'Suhoor, daytime fasting, Iftar, and compassion-centered health exemptions.',
    sectionCount: 3,
  },
] as const;
