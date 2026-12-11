import { draftCatalog } from './fixtures/draftCurriculum';
import {
  getDraftSandboxCatalog,
  getPublishedCatalog,
  type PublishedCatalogView,
} from './publicationGate';
import type { Exercise, Guide, Lesson, SourceRecord } from './schema';

/**
 * Isolated mobile content adapter boundary.
 *
 * Today this serves contract-shaped local fixtures offline without any network dependency.
 * Once Antigravity's audited shared-contract package merges, only this adapter needs to swap
 * its underlying source while screens remain unchanged.
 */
export interface ContentAdapter {
  readonly mode: 'local_fixture_adapter';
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
