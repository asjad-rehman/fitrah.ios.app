import fs from 'node:fs';
import path from 'node:path';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  buildLifecycleReadinessReport,
  projectDraftSandboxCatalog,
  projectPublishedCatalogVerified,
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
  computedIntegrityHash?: string;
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

export interface IngestionOptions {
  /** Require SHA-256 approvedContentHash on published items (default true). */
  requireIntegritySeal?: boolean;
}

/**
 * Validates raw editor catalog input, enforces schema/revision/publication & integrity-seal rules,
 * emits a strictly authoritative published catalog, and isolates unreviewed or seal-invalid items
 * into exclusion reports and non-authoritative draft review bundles.
 */
export async function ingestCatalogBundle(
  rawCatalog: unknown,
  generatedAt: string = new Date().toISOString(),
  options: IngestionOptions = {},
): Promise<IngestionResult> {
  const validation = validateContentCatalog(rawCatalog);
  if (!validation.ok) {
    return { ok: false, issues: validation.issues };
  }

  const catalog: ContentCatalog = validation.data;
  const requireIntegritySeal = options.requireIntegritySeal ?? true;
  const { catalog: authoritativeCatalog, excluded } = await projectPublishedCatalogVerified(
    catalog,
    generatedAt,
    { requireIntegritySeal },
  );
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

  const readiness = await buildLifecycleReadinessReport(catalog);
  const readinessByKey = new Map<string, (typeof readiness)[number]>(
    readiness.map((entry) => [`${entry.contentType}:${entry.id}::v${entry.version}`, entry]),
  );
  const excludedByKey = new Map<string, (typeof excluded)[number]>(
    excluded.map((entry) => [`${entry.contentType}:${entry.id}::v${entry.version}`, entry]),
  );

  const items: IngestionItemReport[] = [
    ...catalog.lessons.map((lesson): IngestionItemReport => {
      const key = `lesson:${lesson.id}::v${lesson.version}`;
      const excl = excludedByKey.get(key);
      const ready = readinessByKey.get(key);
      return {
        contentType: 'lesson',
        id: lesson.id,
        slug: lesson.slug,
        version: lesson.version,
        status: lesson.status,
        includedInPublishedCatalog: excl === undefined,
        reasons: excl ? excl.reasons : [],
        ...(ready?.computedIntegrityHash
          ? { computedIntegrityHash: ready.computedIntegrityHash }
          : {}),
      };
    }),
    ...catalog.guides.map((guide): IngestionItemReport => {
      const key = `guide:${guide.id}::v${guide.version}`;
      const excl = excludedByKey.get(key);
      const ready = readinessByKey.get(key);
      return {
        contentType: 'guide',
        id: guide.id,
        slug: guide.slug,
        version: guide.version,
        status: guide.status,
        includedInPublishedCatalog: excl === undefined,
        reasons: excl ? excl.reasons : [],
        ...(ready?.computedIntegrityHash
          ? { computedIntegrityHash: ready.computedIntegrityHash }
          : {}),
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
  void (async () => {
    const scriptIdx = process.argv.findIndex((arg) => arg.endsWith('ingestCatalog.ts'));
    const { inputPath, outDir } = parseCliArgs(process.argv.slice(scriptIdx + 1));
    let rawInput: unknown = SAMPLE_DRAFT_CATALOG;

    if (inputPath) {
      const resolved = path.resolve(process.cwd(), inputPath);
      rawInput = JSON.parse(fs.readFileSync(resolved, 'utf8')) as unknown;
    }

    const res = await ingestCatalogBundle(rawInput);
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
  })();
}
