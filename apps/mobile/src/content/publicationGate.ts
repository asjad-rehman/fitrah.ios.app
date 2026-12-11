import {
  checkHumanApproval,
  indexCatalogResponse,
  parseContentCatalog,
  projectDraftSandboxCatalog,
  projectPublishedCatalog,
  type CatalogIndex,
  type ContentCatalog,
  type PublicationCheckResult,
} from './contracts';

export type PublishedCatalogView = CatalogIndex;
export { checkHumanApproval, type PublicationCheckResult };

export function parseAndValidateCatalog(raw: unknown): ContentCatalog {
  return parseContentCatalog(raw);
}

/**
 * Authoritative public projection backed by @sabilo/contracts:
 * strictly excludes drafts, withdrawn, superseded, and unreviewed items.
 */
export function getPublishedCatalog(catalog: ContentCatalog): PublishedCatalogView {
  return indexCatalogResponse(projectPublishedCatalog(catalog));
}

/**
 * Non-authoritative projection for explicit opt-in Draft Review Sandbox only.
 */
export function getDraftSandboxCatalog(catalog: ContentCatalog): PublishedCatalogView {
  return projectDraftSandboxCatalog(catalog);
}
