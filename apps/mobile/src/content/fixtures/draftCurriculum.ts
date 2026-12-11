import { beliefExercises, beliefLessons, beliefSources } from '../chapters/belief';
import { SAMPLE_DRAFT_CATALOG, parseContentCatalog, type ContentCatalog } from '../contracts';

/**
 * Unreviewed draft curriculum: the shared @sabilo/contracts fixtures plus the chapters
 * written for the app. Everything here is a draft and is excluded from public views.
 */
export const rawDraftCatalog: ContentCatalog = {
  ...SAMPLE_DRAFT_CATALOG,
  lessons: [...SAMPLE_DRAFT_CATALOG.lessons, ...beliefLessons],
  exercises: [...SAMPLE_DRAFT_CATALOG.exercises, ...beliefExercises],
  sources: [...SAMPLE_DRAFT_CATALOG.sources, ...beliefSources],
};
export const draftCatalog: ContentCatalog = parseContentCatalog(rawDraftCatalog);
