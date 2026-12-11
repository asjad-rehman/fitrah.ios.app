import fs from 'node:fs';
import path from 'node:path';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  buildLifecycleReadinessReport,
  canonicalizeForIntegrity,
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
  recommendedNextStep: string;
  computedIntegrityHash?: string;
}

export interface IngestionDiagnostic {
  itemId?: string;
  version?: number;
  fieldPath: string;
  reason: string;
  recommendedNextStep: string;
}

export interface IngestionReleaseChecksums {
  algorithm: 'sha256';
  timestampExcludedFromHashes: true;
  authoritativeCatalogSha256: string;
  draftReviewBundleSha256: string;
  reportItemsSha256: string;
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
  releaseChecksums: IngestionReleaseChecksums;
  items: IngestionItemReport[];
  diagnostics: IngestionDiagnostic[];
}

export type IngestionResult =
  | {
      ok: false;
      issues: ValidationIssue[];
      diagnostics: IngestionDiagnostic[];
    }
  | {
      ok: true;
      authoritativeCatalog: PublishedCatalogResponse;
      draftReviewBundle: DraftReviewBundle;
      report: IngestionReport;
      releaseChecksums: IngestionReleaseChecksums;
      summaryMarkdown: string;
    };

export interface IngestionOptions {
  /** Require SHA-256 approvedContentHash on published items (default true). */
  requireIntegritySeal?: boolean;
  /** Enforce strict editorial schema checking (unknown keys, supported locales, no orphan exercises; default true). */
  strictSchema?: boolean;
}

function compareByIdAndVersion(
  a: { id: string; version?: number },
  b: { id: string; version?: number },
): number {
  const idCmp = a.id.localeCompare(b.id);
  if (idCmp !== 0) return idCmp;
  return (a.version ?? 0) - (b.version ?? 0);
}

async function sha256Canonical(value: unknown): Promise<string> {
  const canonical = JSON.stringify(canonicalizeForIntegrity(value));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function recommendNextStepForIssue(issue: ValidationIssue): string {
  const msg = issue.message.toLowerCase();
  if (msg.includes('unknown field')) {
    return `Remove unrecognized property at "${issue.path}" or update schema version explicitly.`;
  }
  if (msg.includes('duplicate')) {
    return `Assign unique identifiers or increment version/stage order at "${issue.path}".`;
  }
  if (msg.includes('missing') || msg.includes('orphan') || msg.includes('mismatch')) {
    return `Repair referential link at "${issue.path}" so IDs resolve cleanly across catalog tables.`;
  }
  if (
    msg.includes('verified') ||
    msg.includes('translationattribution') ||
    msg.includes('license')
  ) {
    return `Complete verified source metadata and attribution at "${issue.path}".`;
  }
  if (msg.includes('publication gate')) {
    return `Keep status in "draft" until qualified scholarly reviewer completes approval.`;
  }
  return `Correct schema violation at "${issue.path}" and re-run ingestion validation.`;
}

function recommendNextStepForItem(
  status: string,
  included: boolean,
  reasons: readonly string[],
): string {
  if (included) {
    return 'Published and integrity-sealed; keep claim fields locked unless issuing a new version.';
  }
  if (status === 'withdrawn' || status === 'superseded') {
    return 'Keep excluded from authoritative guidance and confirm non-claim correctionNote is clear.';
  }
  if (reasons.some((r) => /integrity seal mismatch/i.test(r))) {
    return 'Inspect post-approval changes, reset to draft if claims changed, obtain human re-review, and record updated approvedContentHash.';
  }
  if (reasons.some((r) => /not human-verified|missing source/i.test(r))) {
    return 'Verify all referenced sources (locator, translationAttribution, license, verifiedBy, verifiedAt) first.';
  }
  if (reasons.some((r) => /review decision|reviewer identity/i.test(r))) {
    return 'Submit through source_checked -> scholarly_review -> approved before publishing.';
  }
  if (reasons.some((r) => /missing approvedcontenthash/i.test(r))) {
    return 'Have qualified reviewer record SHA-256 approvedContentHash over canonical content before publication.';
  }
  return 'Submit through source_checked -> scholarly_review -> approved before publishing.';
}

function extractItemContext(
  issuePath: string,
  rawCatalog: unknown,
): { itemId?: string; version?: number } {
  if (!rawCatalog || typeof rawCatalog !== 'object') return {};
  const obj = rawCatalog as Record<string, unknown>;
  const match = /^(lessons|guides|sources|exercises|stages)\[(\d+)\]/.exec(issuePath);
  if (!match) return {};
  const list = obj[match[1]!];
  const idx = Number(match[2]);
  if (!Array.isArray(list) || !list[idx] || typeof list[idx] !== 'object') return {};
  const entry = list[idx] as Record<string, unknown>;
  return {
    ...(typeof entry.id === 'string' ? { itemId: entry.id } : {}),
    ...(typeof entry.version === 'number' ? { version: entry.version } : {}),
  };
}

function renderSummaryMarkdown(report: IngestionReport, dryRun: boolean = false): string {
  const lines: string[] = [
    `# Sabilo Editorial Ingestion Summary${dryRun ? ' (Dry Run)' : ''}`,
    '',
    `- **Contract version:** ${report.contractVersion}`,
    `- **Publication gate status:** ${report.publicationGateStatus}`,
    `- **Generated at:** ${report.generatedAt}`,
    `- **Counts:** ${report.counts.publishedLessons} published lessons, ${report.counts.publishedGuides} published guides, ${report.counts.draftLessons} non-published lessons, ${report.counts.draftGuides} non-published guides, ${report.counts.withdrawnOrSuperseded} withdrawn/superseded, ${report.counts.pendingSources} pending sources`,
    '',
    '## Release Checksums (Timestamp-Isolated SHA-256)',
    '',
    `- Authoritative catalog: \`${report.releaseChecksums.authoritativeCatalogSha256}\``,
    `- Draft review bundle: \`${report.releaseChecksums.draftReviewBundleSha256}\``,
    `- Item decisions report: \`${report.releaseChecksums.reportItemsSha256}\``,
    '',
    '## Item Decisions',
    '',
  ];

  for (const item of report.items) {
    const badge = item.includedInPublishedCatalog ? 'PUBLISHED' : item.status.toUpperCase();
    lines.push(`- **[${badge}]** \`${item.id}\` (slug \`${item.slug}\`, v${item.version})`);
    if (item.reasons.length > 0) {
      lines.push(`  - Reasons: ${item.reasons.join('; ')}`);
    }
    lines.push(`  - Next step: ${item.recommendedNextStep}`);
    if (item.computedIntegrityHash) {
      lines.push(`  - Canonical SHA-256: \`${item.computedIntegrityHash}\``);
    }
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Validates raw editor catalog input, enforces strict schema/revision/publication & seal rules,
 * sorts outputs deterministically, emits timestamp-isolated release checksums, and separates
 * unreviewed or excluded items into a non-authoritative draft review bundle + actionable report.
 */
export async function ingestCatalogBundle(
  rawCatalog: unknown,
  generatedAt: string = new Date().toISOString(),
  options: IngestionOptions = {},
): Promise<IngestionResult> {
  const strictSchema = options.strictSchema ?? true;
  const validation = validateContentCatalog(rawCatalog, { strictSchema });
  if (!validation.ok) {
    const diagnostics = validation.issues.map((issue): IngestionDiagnostic => {
      const ctx = extractItemContext(issue.path, rawCatalog);
      return {
        ...ctx,
        fieldPath: issue.path,
        reason: issue.message,
        recommendedNextStep: recommendNextStepForIssue(issue),
      };
    });
    return { ok: false, issues: validation.issues, diagnostics };
  }

  const catalog: ContentCatalog = validation.data;
  const requireIntegritySeal = options.requireIntegritySeal ?? true;
  const { catalog: projectedCatalog, excluded } = await projectPublishedCatalogVerified(
    catalog,
    generatedAt,
    { requireIntegritySeal },
  );

  // Deterministic ordering on all authoritative arrays
  const authoritativeCatalog: PublishedCatalogResponse = {
    ...projectedCatalog,
    stages: [...projectedCatalog.stages].sort(
      (a, b) => a.order - b.order || a.id.localeCompare(b.id),
    ),
    lessons: [...projectedCatalog.lessons].sort(compareByIdAndVersion),
    guides: [...projectedCatalog.guides].sort(compareByIdAndVersion),
    exercises: [...projectedCatalog.exercises].sort((a, b) => a.id.localeCompare(b.id)),
    sources: [...projectedCatalog.sources].sort((a, b) => a.id.localeCompare(b.id)),
    withdrawnNotices: [...(projectedCatalog.withdrawnNotices ?? [])].sort(compareByIdAndVersion),
  };

  const authoritativeCheck = validatePublishedCatalogResponse(authoritativeCatalog);
  if (!authoritativeCheck.ok) {
    return {
      ok: false,
      issues: authoritativeCheck.issues,
      diagnostics: authoritativeCheck.issues.map((issue) => ({
        fieldPath: issue.path,
        reason: issue.message,
        recommendedNextStep: recommendNextStepForIssue(issue),
      })),
    };
  }

  const sandbox = projectDraftSandboxCatalog(catalog);
  const draftReviewBundle: DraftReviewBundle = {
    contractVersion: CONTRACT_VERSION,
    isNonAuthoritativeDraftBundle: true,
    warning:
      'UNREVIEWED DRAFT FIXTURES — FOR EDITORIAL & SCHOLARLY REVIEW ONLY. DO NOT PUBLISH AS AUTHORITATIVE GUIDANCE.',
    generatedAt,
    stages: [...sandbox.stages].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
    lessons: [...sandbox.lessons].sort(compareByIdAndVersion),
    guides: [...sandbox.guides].sort(compareByIdAndVersion),
    exercises: Array.from(sandbox.exercisesById.values()).sort((a, b) => a.id.localeCompare(b.id)),
    sources: Array.from(sandbox.sourcesById.values()).sort((a, b) => a.id.localeCompare(b.id)),
  };

  const readiness = await buildLifecycleReadinessReport(catalog);
  const readinessByKey = new Map<string, (typeof readiness)[number]>(
    readiness.map((entry) => [`${entry.contentType}:${entry.id}::v${entry.version}`, entry]),
  );
  const excludedByKey = new Map<string, (typeof excluded)[number]>(
    excluded.map((entry) => [`${entry.contentType}:${entry.id}::v${entry.version}`, entry]),
  );

  const unsortedItems: IngestionItemReport[] = [
    ...catalog.lessons.map((lesson): IngestionItemReport => {
      const key = `lesson:${lesson.id}::v${lesson.version}`;
      const excl = excludedByKey.get(key);
      const ready = readinessByKey.get(key);
      const reasons = excl ? excl.reasons : [];
      return {
        contentType: 'lesson',
        id: lesson.id,
        slug: lesson.slug,
        version: lesson.version,
        status: lesson.status,
        includedInPublishedCatalog: excl === undefined,
        reasons,
        recommendedNextStep: recommendNextStepForItem(lesson.status, excl === undefined, reasons),
        ...(ready?.computedIntegrityHash
          ? { computedIntegrityHash: ready.computedIntegrityHash }
          : {}),
      };
    }),
    ...catalog.guides.map((guide): IngestionItemReport => {
      const key = `guide:${guide.id}::v${guide.version}`;
      const excl = excludedByKey.get(key);
      const ready = readinessByKey.get(key);
      const reasons = excl ? excl.reasons : [];
      return {
        contentType: 'guide',
        id: guide.id,
        slug: guide.slug,
        version: guide.version,
        status: guide.status,
        includedInPublishedCatalog: excl === undefined,
        reasons,
        recommendedNextStep: recommendNextStepForItem(guide.status, excl === undefined, reasons),
        ...(ready?.computedIntegrityHash
          ? { computedIntegrityHash: ready.computedIntegrityHash }
          : {}),
      };
    }),
  ];

  const items = unsortedItems.sort((a, b) => {
    const typeCmp = a.contentType.localeCompare(b.contentType);
    if (typeCmp !== 0) return typeCmp;
    return compareByIdAndVersion(a, b);
  });

  const diagnostics: IngestionDiagnostic[] = items
    .filter((item) => !item.includedInPublishedCatalog)
    .map((item) => ({
      itemId: item.id,
      version: item.version,
      fieldPath: `${item.contentType === 'lesson' ? 'lessons' : 'guides'}[id=${item.id},v${item.version}]`,
      reason: item.reasons.join('; '),
      recommendedNextStep: item.recommendedNextStep,
    }));

  // Compute deterministic release checksums excluding generatedAt so runs over unchanged content compare identically
  const { generatedAt: _authTs, ...authoritativeSubstantive } = authoritativeCatalog;
  const { generatedAt: _draftTs, ...draftSubstantive } = draftReviewBundle;
  void _authTs;
  void _draftTs;

  const releaseChecksums: IngestionReleaseChecksums = {
    algorithm: 'sha256',
    timestampExcludedFromHashes: true,
    authoritativeCatalogSha256: await sha256Canonical(authoritativeSubstantive),
    draftReviewBundleSha256: await sha256Canonical(draftSubstantive),
    reportItemsSha256: await sha256Canonical(items),
  };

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
    releaseChecksums,
    items,
    diagnostics,
  };

  const summaryMarkdown = renderSummaryMarkdown(report);

  return {
    ok: true,
    authoritativeCatalog,
    draftReviewBundle,
    report,
    releaseChecksums,
    summaryMarkdown,
  };
}

function parseCliArgs(argv: string[]): {
  inputPath?: string;
  outDir?: string;
  dryRun: boolean;
} {
  const result: { inputPath?: string; outDir?: string; dryRun: boolean } = { dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--input' && argv[i + 1]) {
      result.inputPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--out-dir' && argv[i + 1]) {
      result.outDir = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--dry-run') {
      result.dryRun = true;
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
    const { inputPath, outDir, dryRun } = parseCliArgs(process.argv.slice(scriptIdx + 1));
    let rawInput: unknown = SAMPLE_DRAFT_CATALOG;

    if (inputPath) {
      const resolved = path.resolve(process.cwd(), inputPath);
      try {
        rawInput = JSON.parse(fs.readFileSync(resolved, 'utf8')) as unknown;
      } catch (err) {
        console.error(
          JSON.stringify(
            {
              ok: false,
              diagnostics: [
                {
                  fieldPath: 'input',
                  reason: `Failed to read or parse JSON input (${err instanceof Error ? err.message : 'invalid input'}).`,
                  recommendedNextStep: 'Verify file exists and contains valid UTF-8 JSON.',
                },
              ],
            },
            null,
            2,
          ),
        );
        process.exit(1);
      }
    }

    const res = await ingestCatalogBundle(rawInput);
    if (!res.ok) {
      console.error(
        'Content ingestion validation failed:',
        JSON.stringify({ issues: res.issues, diagnostics: res.diagnostics }, null, 2),
      );
      process.exit(1);
    }

    if (outDir && !dryRun) {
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
      fs.writeFileSync(path.join(targetDir, 'ingestion-summary.md'), res.summaryMarkdown, 'utf8');
      fs.writeFileSync(
        path.join(targetDir, 'release-checksums.json'),
        JSON.stringify(res.releaseChecksums, null, 2) + '\n',
        'utf8',
      );
    }

    if (dryRun) {
      console.log(
        JSON.stringify(
          {
            dryRun: true,
            authoritativeCatalog: res.authoritativeCatalog,
            releaseChecksums: res.releaseChecksums,
            report: res.report,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(JSON.stringify(res.report, null, 2));
    }
  })();
}
