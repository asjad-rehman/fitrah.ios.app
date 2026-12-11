import fs from 'node:fs';
import path from 'node:path';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  projectDraftSandboxCatalog,
  projectPublishedCatalog,
  validateContentCatalog,
  validatePublishedCatalogResponse,
  type ContentCatalog,
  type Exercise,
  type Guide,
  type Lesson,
  type PublishedCatalogResponse,
  type SourceRecord,
  type Stage,
  type ValidationIssue,
} from '../../packages/contracts/src';

export interface DraftReviewBundle {
  contractVersion: typeof CONTRACT_VERSION;
  isNonAuthoritativeDraftBundle: true;
  warning: string;
  generatedAt: string;
  stages: Stage[];
  lessons: Lesson[];
  guides: Guide[];
  exercises: Exercise[];
  sources: SourceRecord[];
}

export interface IngestionItemReport {
  contentType: 'lesson' | 'guide';
  id: string;
  slug: string;
  version: number;
  status: string;
  includedInPublishedCatalog: boolean;
  reasons: string[];
}

export interface IngestionReport {
  contractVersion: typeof CONTRACT_VERSION;
  generatedAt: string;
  publicationGateStatus: PublishedCatalogResponse['publicationGateStatus'];
  counts: {
    stages: number;
    publishedLessons: number;
    publishedGuides: number;
    publishedExercises: number;
    publishedSources: number;
    draftLessons: number;
    draftGuides: number;
    withdrawnOrSuperseded: number;
    pendingSources: number;
  };
  items: IngestionItemReport[];
}

export type IngestionResult =
  | {
      ok: false;
      issues: ValidationIssue[];
    }
  | {
      ok: true;
      authoritativeCatalog: PublishedCatalogResponse;
      draftReviewBundle: DraftReviewBundle;
      report: IngestionReport;
    };

/**
 * Validates raw editor catalog input, enforces schema/revision/publication rules,
 * emits a strictly authoritative published catalog, and isolates unreviewed drafts
 * into a clearly marked non-authoritative review bundle.
 */
export function ingestCatalogBundle(
  rawCatalog: unknown,
  generatedAt: string = new Date().toISOString(),
): IngestionResult {
  const validation = validateContentCatalog(rawCatalog);
  if (!validation.ok) {
    return { ok: false, issues: validation.issues };
  }

  const catalog: ContentCatalog = validation.data;
  const authoritativeCatalog = projectPublishedCatalog(catalog, generatedAt);
  const authoritativeCheck = validatePublishedCatalogResponse(authoritativeCatalog);
  if (!authoritativeCheck.ok) {
    return { ok: false, issues: authoritativeCheck.issues };
  }

  const sandbox = projectDraftSandboxCatalog(catalog);
  const draftReviewBundle: DraftReviewBundle = {
    contractVersion: CONTRACT_VERSION,
    isNonAuthoritativeDraftBundle: true,
    warning:
      'UNREVIEWED DRAFT FIXTURES — FOR EDITORIAL & SCHOLARLY REVIEW ONLY. DO NOT PUBLISH AS AUTHORITATIVE GUIDANCE.',
    generatedAt,
    stages: sandbox.stages,
    lessons: sandbox.lessons,
    guides: sandbox.guides,
    exercises: Array.from(sandbox.exercisesById.values()),
    sources: Array.from(sandbox.sourcesById.values()),
  };

  const publishedLessonIds = new Set(
    authoritativeCatalog.lessons.map((l) => `${l.id}::v${l.version}`),
  );
  const publishedGuideIds = new Set(
    authoritativeCatalog.guides.map((g) => `${g.id}::v${g.version}`),
  );
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));

  const items: IngestionItemReport[] = [
    ...catalog.lessons.map((lesson): IngestionItemReport => {
      const included = publishedLessonIds.has(`${lesson.id}::v${lesson.version}`);
      const reasons: string[] = [];
      if (!included) {
        if (lesson.status !== 'published') reasons.push(`status is "${lesson.status}"`);
        if (lesson.review.decision !== 'approved') {
          reasons.push(`review decision is "${lesson.review.decision}"`);
        }
        for (const srcId of lesson.sourceIds) {
          const src = sourceMap.get(srcId);
          if (
            !src ||
            src.verificationStatus !== 'verified' ||
            src.type === 'editorial_placeholder'
          ) {
            reasons.push(`source "${srcId}" pending verification`);
          }
        }
      }
      return {
        contentType: 'lesson',
        id: lesson.id,
        slug: lesson.slug,
        version: lesson.version,
        status: lesson.status,
        includedInPublishedCatalog: included,
        reasons,
      };
    }),
    ...catalog.guides.map((guide): IngestionItemReport => {
      const included = publishedGuideIds.has(`${guide.id}::v${guide.version}`);
      const reasons: string[] = [];
      if (!included) {
        if (guide.status !== 'published') reasons.push(`status is "${guide.status}"`);
        if (guide.review.decision !== 'approved') {
          reasons.push(`review decision is "${guide.review.decision}"`);
        }
        for (const srcId of guide.sourceIds) {
          const src = sourceMap.get(srcId);
          if (
            !src ||
            src.verificationStatus !== 'verified' ||
            src.type === 'editorial_placeholder'
          ) {
            reasons.push(`source "${srcId}" pending verification`);
          }
        }
      }
      return {
        contentType: 'guide',
        id: guide.id,
        slug: guide.slug,
        version: guide.version,
        status: guide.status,
        includedInPublishedCatalog: included,
        reasons,
      };
    }),
  ];

  const report: IngestionReport = {
    contractVersion: CONTRACT_VERSION,
    generatedAt,
    publicationGateStatus: authoritativeCatalog.publicationGateStatus,
    counts: {
      stages: authoritativeCatalog.stages.length,
      publishedLessons: authoritativeCatalog.lessons.length,
      publishedGuides: authoritativeCatalog.guides.length,
      publishedExercises: authoritativeCatalog.exercises.length,
      publishedSources: authoritativeCatalog.sources.length,
      draftLessons: catalog.lessons.filter(
        (l) => l.status !== 'published' && l.status !== 'withdrawn' && l.status !== 'superseded',
      ).length,
      draftGuides: catalog.guides.filter(
        (g) => g.status !== 'published' && g.status !== 'withdrawn' && g.status !== 'superseded',
      ).length,
      withdrawnOrSuperseded:
        catalog.lessons.filter((l) => l.status === 'withdrawn' || l.status === 'superseded')
          .length +
        catalog.guides.filter((g) => g.status === 'withdrawn' || g.status === 'superseded').length,
      pendingSources: catalog.sources.filter(
        (s) => s.verificationStatus !== 'verified' || s.type === 'editorial_placeholder',
      ).length,
    },
    items,
  };

  return {
    ok: true,
    authoritativeCatalog,
    draftReviewBundle,
    report,
  };
}

function parseCliArgs(argv: string[]): { inputPath?: string; outDir?: string } {
  const result: { inputPath?: string; outDir?: string } = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--input' && argv[i + 1]) {
      result.inputPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--out-dir' && argv[i + 1]) {
      result.outDir = argv[i + 1];
      i += 1;
    }
  }
  return result;
}

const isMainEntry =
  typeof process !== 'undefined' &&
  !process.env.VITEST &&
  Array.isArray(process.argv) &&
  process.argv.some((arg) => arg.endsWith('ingestCatalog.ts'));

if (isMainEntry) {
  const scriptIdx = process.argv.findIndex((arg) => arg.endsWith('ingestCatalog.ts'));
  const { inputPath, outDir } = parseCliArgs(process.argv.slice(scriptIdx + 1));
  let rawInput: unknown = SAMPLE_DRAFT_CATALOG;

  if (inputPath) {
    const resolved = path.resolve(process.cwd(), inputPath);
    rawInput = JSON.parse(fs.readFileSync(resolved, 'utf8')) as unknown;
  }

  const res = ingestCatalogBundle(rawInput);
  if (!res.ok) {
    console.error('Content ingestion validation failed:', JSON.stringify(res.issues, null, 2));
    process.exit(1);
  }

  if (outDir) {
    const targetDir = path.resolve(process.cwd(), outDir);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(
      path.join(targetDir, 'published-catalog.json'),
      JSON.stringify(res.authoritativeCatalog, null, 2) + '\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(targetDir, 'draft-review-bundle.json'),
      JSON.stringify(res.draftReviewBundle, null, 2) + '\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(targetDir, 'ingestion-report.json'),
      JSON.stringify(res.report, null, 2) + '\n',
      'utf8',
    );
  }

  console.log(JSON.stringify(res.report, null, 2));
}
