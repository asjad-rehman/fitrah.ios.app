export interface QafAdapterConfig {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface VerifiedSourceLookup {
  id: string;
  work: string;
  locator: string;
  url?: string;
  verificationStatus: 'verified' | 'pending_verification';
  type: 'quran' | 'hadith' | 'scholarly' | 'editorial_placeholder';
}

export interface GroundedQafCitation {
  sourceId: string;
  locator: string;
  title: string;
  url?: string;
}

export type QafLookupOutcome =
  | {
      status: 'unavailable';
      reason: string;
    }
  | {
      status: 'upstream_failure';
      reason: string;
    }
  | {
      status: 'abstain';
      reason: string;
      citations: [];
    }
  | {
      status: 'grounded';
      citations: GroundedQafCitation[];
    };

/**
 * Credential-free Qaf API v1 adapter boundary (P1 preparation).
 * - Disabled by default (`unavailable`) unless a server-side apiKey is explicitly configured.
 * - Never sends or logs raw user questions to external hosts without configuration.
 * - Strictly filters upstream search hits to Sabilo's human-verified source records,
 *   abstaining whenever retrieval fails, times out, or returns unverified references.
 */
export function createQafProviderBoundary(config: QafAdapterConfig = {}) {
  const baseUrl = (config.baseUrl ?? 'https://api.qaf.ai/v1').replace(/\/+$/, '');
  const timeoutMs = config.timeoutMs ?? 4_000;
  const fetchFn = config.fetchImpl ?? fetch;

  async function searchVerifiedCitations(
    query: string,
    verifiedSources: ReadonlyMap<string, VerifiedSourceLookup>,
    externalSignal?: AbortSignal,
  ): Promise<QafLookupOutcome> {
    const trimmed = query.trim();
    if (!config.apiKey || config.apiKey.trim().length === 0) {
      return {
        status: 'unavailable',
        reason: 'Qaf API credentials are not configured on this server.',
      };
    }

    if (trimmed.length === 0 || trimmed.length > 1000) {
      return {
        status: 'abstain',
        reason: 'Query must be between 1 and 1000 characters.',
        citations: [],
      };
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('Qaf upstream request timed out'));
      }, timeoutMs);
    });

    const fetchPromise = fetchFn(`${baseUrl}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({ query: trimmed, limit: 5 }),
      signal: controller.signal,
    });
    fetchPromise.catch(() => {});

    try {
      const response = await Promise.race([fetchPromise, timeoutPromise]);
      if (response.status === 429 || !response.ok) {
        return {
          status: 'upstream_failure',
          reason: `Qaf upstream returned HTTP ${response.status}.`,
        };
      }

      const raw: unknown = await response.json();
      if (
        typeof raw !== 'object' ||
        raw === null ||
        !Array.isArray((raw as Record<string, unknown>).results)
      ) {
        return {
          status: 'upstream_failure',
          reason: 'Unexpected response shape from Qaf search endpoint.',
        };
      }

      const results = (raw as { results: unknown[] }).results;
      const grounded: GroundedQafCitation[] = [];

      for (const hit of results) {
        if (typeof hit !== 'object' || hit === null) continue;
        const candidateSourceId = (hit as Record<string, unknown>).sourceId;
        if (typeof candidateSourceId !== 'string') continue;

        const source = verifiedSources.get(candidateSourceId);
        if (
          !source ||
          source.verificationStatus !== 'verified' ||
          source.type === 'editorial_placeholder'
        ) {
          continue;
        }

        // Construct citation strictly from Sabilo's verified SourceRecord, never raw upstream text.
        grounded.push({
          sourceId: source.id,
          locator: source.locator,
          title: source.work,
          ...(source.url ? { url: source.url } : {}),
        });
      }

      if (grounded.length === 0) {
        return {
          status: 'abstain',
          reason: 'No Qaf retrieval hit matched a human-verified Sabilo source record.',
          citations: [],
        };
      }

      return { status: 'grounded', citations: grounded };
    } catch {
      return {
        status: 'upstream_failure',
        reason: 'Qaf retrieval timed out or encountered a network failure.',
      };
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  return { searchVerifiedCitations };
}
