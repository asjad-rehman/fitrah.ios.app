import {
  SAMPLE_DRAFT_CATALOG,
  parseContentCatalog,
  projectPublishedCatalog,
  validatePublishedCatalogResponse,
} from '../../packages/contracts/src';

const validated = parseContentCatalog(SAMPLE_DRAFT_CATALOG);
const published = projectPublishedCatalog(validated);
const check = validatePublishedCatalogResponse(published);

if (!check.ok) {
  console.error('Published catalog contract validation failed:', check.issues);
  process.exit(1);
}

if (published.lessons.length !== 0 || published.guides.length !== 0) {
  console.error(
    'Publication gate violation: unreviewed draft items appeared in published catalog.',
  );
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      contractVersion: published.contractVersion,
      publicationGateStatus: published.publicationGateStatus,
      stages: published.stages.length,
      lessons: published.lessons.length,
      guides: published.guides.length,
      exercises: published.exercises.length,
      sources: published.sources.length,
    },
    null,
    2,
  ),
);
