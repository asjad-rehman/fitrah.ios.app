import { beliefExercises, beliefLessons, beliefSources } from '../chapters/belief';
import { everydayExercises, everydayLessons } from '../chapters/everyday';
import { moralsExercises, moralsLessons, riyadSources } from '../chapters/morals';
import { muslimSources, obligationsExercises, obligationsLessons } from '../chapters/obligations';
import { bukhariSources, prophetExercises, prophetLessons } from '../chapters/prophet';
import { quranExercises, quranLessons, quranSources } from '../chapters/quran';
import { hardshipGuides } from '../guides/hardship';
import { practiceGuides, practiceSources } from '../guides/practice';
import { SAMPLE_DRAFT_CATALOG, parseContentCatalog, type ContentCatalog } from '../contracts';

/**
 * Unreviewed draft curriculum: the shared @sabilo/contracts fixtures plus the chapters
 * written for the app. Everything here is a draft and is excluded from public views.
 */
export const rawDraftCatalog: ContentCatalog = {
  ...SAMPLE_DRAFT_CATALOG,
  lessons: [
    ...SAMPLE_DRAFT_CATALOG.lessons,
    ...beliefLessons,
    ...moralsLessons,
    ...obligationsLessons,
    ...prophetLessons,
    ...quranLessons,
    ...everydayLessons,
  ],
  exercises: [
    ...SAMPLE_DRAFT_CATALOG.exercises,
    ...beliefExercises,
    ...moralsExercises,
    ...obligationsExercises,
    ...prophetExercises,
    ...quranExercises,
    ...everydayExercises,
  ],
  guides: [
    ...SAMPLE_DRAFT_CATALOG.guides.map((g) => practiceGuides.find((p) => p.id === g.id) ?? g),
    ...hardshipGuides,
  ],
  sources: [
    ...SAMPLE_DRAFT_CATALOG.sources,
    ...beliefSources,
    ...riyadSources,
    ...bukhariSources,
    ...muslimSources,
    ...quranSources,
    ...practiceSources,
  ],
};
export const draftCatalog: ContentCatalog = parseContentCatalog(rawDraftCatalog);
