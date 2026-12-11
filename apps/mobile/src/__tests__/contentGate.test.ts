import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draftCatalog, rawDraftCatalog } from '../content/fixtures/draftCurriculum.ts';
import {
  getDraftSandboxCatalog,
  getPublishedCatalog,
  parseAndValidateCatalog,
} from '../content/publicationGate.ts';

describe('mobile content schema and publication gate', () => {
  it('validates the built-in draft curriculum fixture cleanly', () => {
    assert.equal(draftCatalog.stages.length, 6);
    assert.equal(draftCatalog.lessons.length, 25);
    assert.equal(draftCatalog.guides.length, 3);
  });

  it('strictly excludes all draft lessons, guides, exercises, and sources from public views', () => {
    const pub = getPublishedCatalog(draftCatalog);
    assert.equal(pub.stages.length, 6);
    assert.equal(pub.lessons.length, 0);
    assert.equal(pub.guides.length, 0);
    assert.equal(pub.exercisesById.size, 0);
    assert.equal(pub.sourcesById.size, 0);
  });

  it('exposes draft fixtures only via the explicit opt-in sandbox projection', () => {
    const sandbox = getDraftSandboxCatalog(draftCatalog);
    assert.equal(sandbox.lessons.length, 25);
    assert.equal(sandbox.guides.length, 3);
    assert.equal(
      sandbox.guides.every((g) => g.directAccess === true),
      true,
    );
  });

  it('rejects published items that lack qualified human approval or verified sources', () => {
    const unreviewedPublished = structuredClone(rawDraftCatalog);
    (unreviewedPublished.lessons[0] as { status: string }).status = 'published';

    assert.throws(() => parseAndValidateCatalog(unreviewedPublished), /failed publication gate/);
  });

  it('allows a properly human-reviewed lesson with verified sources into the public catalog', () => {
    const approved = structuredClone(rawDraftCatalog);
    const src = approved.sources[0] as Record<string, unknown>;
    src.type = 'quran';
    src.verificationStatus = 'verified';
    src.verifiedBy = 'Qualified Scholar';
    src.verifiedAt = '2026-12-10T12:00:00.000Z';

    const lesson = approved.lessons[0] as Record<string, unknown>;
    lesson.status = 'published';
    lesson.review = {
      decision: 'approved',
      reviewerName: 'Qualified Scholar',
      reviewerRole: 'Islamic Studies Reviewer',
      reviewedAt: '2026-12-10T12:00:00.000Z',
      approvedVersion: 1,
    };

    const validated = parseAndValidateCatalog(approved);
    const pub = getPublishedCatalog(validated);
    assert.equal(pub.lessons.length, 1);
    assert.equal(pub.lessons[0].slug, 'who-is-allah');
    assert.equal(pub.exercisesById.size, 1);
    assert.equal(pub.sourcesById.size, 1);
  });

  it('rejects broken cross-references and malformed catalog shapes', () => {
    assert.throws(() => parseAndValidateCatalog({ stages: 'bad' }));

    const broken = structuredClone(rawDraftCatalog);
    broken.lessons[0].stageId = 'stage-nonexistent';
    assert.throws(() => parseAndValidateCatalog(broken), /unknown stage/);
  });
});
