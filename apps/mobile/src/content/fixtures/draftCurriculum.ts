import { SAMPLE_DRAFT_CATALOG, parseContentCatalog, type ContentCatalog } from '../contracts';

/**
 * Canonical unreviewed draft curriculum sourced directly from @sabilo/contracts.
 * All lessons, guides, and sources here remain draft and are excluded from public views.
 */
export const rawDraftCatalog: ContentCatalog = SAMPLE_DRAFT_CATALOG;
export const draftCatalog: ContentCatalog = parseContentCatalog(SAMPLE_DRAFT_CATALOG);
