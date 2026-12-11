# Sabilo Content Lifecycle & Integrity Seal Specification

This document defines the unified editorial and scholarly publication lifecycle shared across `@sabilo/contracts`, the local ingestion CLI (`worker/src/ingestCatalog.ts`), the Worker (`worker/src/app.ts`), and the PostgreSQL schema (`supabase/migrations/`).

> **Hard boundary:** The lifecycle state machine and SHA-256 `approvedContentHash` seal are mechanical controls that prevent unreviewed, unverified, or silently modified material from entering authoritative public output. They do **not** certify religious correctness; every published lesson or guide requires qualified human scholarly approval recorded in metadata.

---

## 1. Status Definitions

| Status             | Authoritative Public Visibility | Meaning                                                                                                                                                           |
| ------------------ | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draft`            | Never                           | Initial authoring state or returned state after a claim-changing edit. Only exposed in explicit opt-in draft sandboxes.                                           |
| `source_checked`   | Never                           | All referenced source records exist, are `verificationStatus: "verified"`, are not `editorial_placeholder`, and carry attribution/license metadata.               |
| `scholarly_review` | Never                           | Submitted to a qualified human reviewer for religious accuracy, translation, exercise feedback, and school-scope review.                                          |
| `approved`         | Never (pre-release)             | Qualified reviewer recorded `decision: "approved"`, `reviewerName`, `reviewerRole`, `reviewedAt`, `approvedVersion === version`, and exact `approvedContentHash`. |
| `published`        | Yes (at most one per slug)      | Actively served in `GET /api/catalog` (`publicationGateStatus: "published_available"`). Immutable in-place for claim-bearing fields.                              |
| `withdrawn`        | Never (notice only)             | Permanently removed from authoritative guidance for that version; emits `WithdrawnContentNotice` with non-claim correction metadata only.                         |
| `superseded`       | Never (notice only)             | Replaced by a newer `approved` or `published` `supersededByVersion > version` of the same slug while preserving saved learner progress records.                   |

---

## 2. Legal Transitions & Actor Roles

Defined authoritatively in [`packages/contracts/src/lifecycle.ts`](../packages/contracts/src/lifecycle.ts):

- **Allowed transitions (`ALLOWED_CONTENT_TRANSITIONS`):**
  - `draft` → `source_checked`, `withdrawn`
  - `source_checked` → `draft`, `scholarly_review`, `withdrawn`
  - `scholarly_review` → `draft`, `source_checked`, `approved`, `withdrawn`
  - `approved` → `draft`, `published`, `withdrawn`, `superseded`
  - `published` → `withdrawn`, `superseded`
  - `withdrawn` → _(terminal)_
  - `superseded` → _(terminal)_
- **Roles (`LIFECYCLE_ACTOR_ROLES`):**
  - `author_editor`: submits drafts for source checks or returns pre-published items to `draft` with approval cleared (`resetApprovalAfterClaimEdit`).
  - `source_verifier`: verifies source locators, licenses, and attributions (`draft <-> source_checked -> scholarly_review`).
  - `scholarly_reviewer`: approves (`scholarly_review -> approved`), requests changes (`-> draft` / `-> source_checked`), or withdraws/publishes/supersedes.
  - `publisher_gate`: promotes already-`approved` sealed items to `published` (enforcing single active `published` version per slug) or marks old versions `superseded`.
  - `governance_withdrawer`: moves any non-terminal version to `withdrawn`.
- **Claim-changing edit invalidation rule:**
  - Any modification to claim-bearing fields in `source_checked`, `scholarly_review`, or `approved` items requires resetting the item back to `draft` via `resetApprovalAfterClaimEdit`, clearing prior approval decision, reviewer binding, and `approvedContentHash`.
  - Revisions to `published` items never mutate existing claims in-place; editors must author `version + 1` in `draft`, pass human review, and transition the prior version forward to `superseded`.
- **School-scope continuity across revisions:**
  - A `superseded` item and its replacement version must keep identical `schoolScope` unless `correctionNote` explicitly explains the scope change (verified in both `validateContentTransition` and `validateCatalogRevisions`).

---

## 3. Canonical SHA-256 Integrity Seal (`approvedContentHash`)

Defined in [`packages/contracts/src/integrity.ts`](../packages/contracts/src/integrity.ts) using deterministic canonical JSON serialization (`canonicalizeForIntegrity`) and Web Crypto SHA-256 (`crypto.subtle.digest`).

### Claim-Protected Fields (Hash Invalidated if Modified)

- **Lessons:** `id`, `slug`, `version`, `locale`, `audience` (sorted), `title`, `objective`, `schoolScope`, ordered `steps` (`id`, `title`, `body`, `excerpt.{label,arabic,transliteration,translation}`, `schoolNote`), ordered `exerciseIds`, full ordered `exercises` (`id`, `lessonId`, `type`, `prompt`, ordered `options.{id,label,hint,feedback}`, `correctOptionId`, `takeaway`, ordered `sourceIds`), full unique referenced `SourceRecord` objects sorted by `id` (`id`, `type`, `work`, `locator`, `translationAttribution`, `license`, `url`, `verificationStatus`, `verifiedBy`, `verifiedAt`), and `reviewBinding.{decision,approvedVersion}`.
- **Guides:** `id`, `slug`, `category`, `version`, `title`, `objective`, `directAccess`, `schoolScope`, ordered `steps` (`id`, `title`, `instruction`, `arabic`, `transliteration`, `translation`, `schoolScope`), ordered `sourceIds`, full unique referenced `SourceRecord` objects sorted by `id`, and `reviewBinding.{decision,approvedVersion}`.

### Explicitly Excluded Presentation & Lifecycle Metadata

Only the following non-claim fields may change without invalidating an existing scholarly claim seal:

- `status`, `supersededByVersion`, `withdrawnAt`, `withdrawalReason`, `correctionNote` (so post-approval transitions such as `approved -> published -> superseded` preserve the verified claim digest).
- `stageId` (journey display ordering slot), `author` (editorial credit byline), `durationMinutes` (UI reading-time hint), `review.reviewerName`, `review.reviewerRole`, `review.reviewedAt`, `review.notes`, `review.approvedContentHash`.

No helper in the codebase automatically stamps human approval decisions onto real religious content; editorial ingestion (`ingestCatalogBundle`) excludes any `published` item with a missing, malformed, stale, or mismatched `approvedContentHash` from authoritative output and records the exact failure reason in `report.items`.
