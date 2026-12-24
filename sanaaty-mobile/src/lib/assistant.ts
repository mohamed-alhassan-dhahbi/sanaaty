import { ApiError, apiRequest } from '@/lib/api';
import { AI_SERVICE_URL } from '@/lib/config';
import type {
  ArtisanPublic,
  PageResponse,
  ProductSummary,
  ShopPublic,
} from '@/lib/types';
import {
  buildProximityParams,
  sanitizeCity,
  truncateKeyword,
  type Coordinates,
} from '@/lib/validation';

export const ASSISTANT_INTENTS = [
  'FIND_PRODUCT',
  'FIND_SHOP',
  'FIND_ARTISAN',
  'FIND_SERVICE',
  'FIND_PRODUCT_AND_SERVICE',
  'ASK_CLARIFICATION',
  'OUT_OF_SCOPE',
] as const;

export type AssistantIntent = (typeof ASSISTANT_INTENTS)[number];

export const ASSISTANT_FALLBACK_REASONS = [
  'TIMEOUT',
  'QUOTA_EXCEEDED',
  'INVALID_AI_OUTPUT',
  'PROVIDER_UNAVAILABLE',
] as const;

export type AssistantFallbackReason = (typeof ASSISTANT_FALLBACK_REASONS)[number];

export const ASSISTANT_MODE_AI_ORCHESTRATED = 'AI_ORCHESTRATED';
export const ASSISTANT_MODE_CLASSIC_FALLBACK = 'CLASSIC_FALLBACK';

export interface AssistantSearchResponse {
  mode: typeof ASSISTANT_MODE_AI_ORCHESTRATED | typeof ASSISTANT_MODE_CLASSIC_FALLBACK;
  degraded: boolean;
  fallbackReason?: AssistantFallbackReason | null;
  intent: AssistantIntent;
  clarificationQuestion?: string | null;
  message?: string | null;
  appliedFilters: Record<string, unknown>;
  products: ProductSummary[];
  shops: ShopPublic[];
  artisans: ArtisanPublic[];
  services: ArtisanPublic[];
}

export const CLASSIC_FALLBACK_MESSAGE =
  'L’assistant IA est temporairement indisponible. Voici les résultats de la recherche classique.';
export const OUT_OF_SCOPE_MESSAGE =
  'Je peux vous aider à trouver des produits, boutiques, artisans ou services sur Sana3ty.';
export const NO_RESULTS_MESSAGE =
  'Aucun résultat trouvé pour ces critères. Essayez d’élargir la zone ou de modifier votre recherche.';
export const ASSISTANT_UNAVAILABLE_MESSAGE =
  'La recherche est momentanément indisponible. Réessayez plus tard.';

export const ASSISTANT_FALLBACK_REASON_LABELS: Record<AssistantFallbackReason, string> = {
  TIMEOUT: 'délai de réponse dépassé',
  QUOTA_EXCEEDED: 'quota du fournisseur IA atteint',
  INVALID_AI_OUTPUT: 'réponse du fournisseur IA invalide',
  PROVIDER_UNAVAILABLE: 'fournisseur IA indisponible',
};

export const ASSISTANT_MAX_QUERY_LENGTH = 500;
export const ASSISTANT_MAX_CITY_LENGTH = 100;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isResultItemList(value: unknown): value is Record<string, unknown>[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isObject(item) && typeof item.id === 'string' && item.id.length > 0)
  );
}

export function isAssistantSearchResponse(value: unknown): value is AssistantSearchResponse {
  if (!isObject(value)) {
    return false;
  }
  const validMode =
    value.mode === ASSISTANT_MODE_AI_ORCHESTRATED ||
    value.mode === ASSISTANT_MODE_CLASSIC_FALLBACK;
  const validIntent = ASSISTANT_INTENTS.includes(value.intent as AssistantIntent);
  const validFallbackReason =
    value.fallbackReason === undefined ||
    value.fallbackReason === null ||
    ASSISTANT_FALLBACK_REASONS.includes(value.fallbackReason as AssistantFallbackReason);

  return (
    validMode &&
    typeof value.degraded === 'boolean' &&
    validIntent &&
    validFallbackReason &&
    (value.clarificationQuestion === undefined ||
      value.clarificationQuestion === null ||
      typeof value.clarificationQuestion === 'string') &&
    (value.message === undefined ||
      value.message === null ||
      typeof value.message === 'string') &&
    isObject(value.appliedFilters) &&
    isResultItemList(value.products) &&
    isResultItemList(value.shops) &&
    isResultItemList(value.artisans) &&
    isResultItemList(value.services)
  );
}

export interface AssistantSearchInput {
  query: string;
  city?: string;
  proximity?: {
    active: boolean;
    coordinates: Coordinates | null;
    radiusKm: number;
  };
}

export interface AssistantSearchOutcome {
  response: AssistantSearchResponse;
  searchedQuery: string;
  searchedCity: string;
  proximityParams: ReturnType<typeof buildProximityParams>;
}

const ASSISTANT_TIMEOUT_MS = 10000;
const CLASSIC_TIMEOUT_MS = 8000;
const CLASSIC_SIZE = 20;

function buildPayload(input: AssistantSearchInput): Record<string, unknown> {
  const query = input.query.trim().slice(0, ASSISTANT_MAX_QUERY_LENGTH);
  const city = input.city ? sanitizeCity(input.city) : '';
  const proximityParams = input.proximity
    ? buildProximityParams(
        input.proximity.active,
        input.proximity.coordinates,
        input.proximity.radiusKm,
      )
    : {};
  return {
    query,
    ...(city ? { city } : {}),
    ...proximityParams,
  };
}

async function callAssistantService(
  payload: Record<string, unknown>,
): Promise<{ kind: 'ok'; data: AssistantSearchResponse } | { kind: 'bad_request' } | { kind: 'fallback'; reason: AssistantFallbackReason }> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ASSISTANT_TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/api/assistant/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (response.status === 400) {
      return { kind: 'bad_request' };
    }
    if (!response.ok) {
      return {
        kind: 'fallback',
        reason: response.status === 429 ? 'QUOTA_EXCEEDED' : 'PROVIDER_UNAVAILABLE',
      };
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      return { kind: 'fallback', reason: 'INVALID_AI_OUTPUT' };
    }
    if (!isAssistantSearchResponse(data)) {
      return { kind: 'fallback', reason: 'INVALID_AI_OUTPUT' };
    }
    return { kind: 'ok', data };
  } catch (error) {
    if (timedOut || (error instanceof Error && error.name === 'AbortError')) {
      return { kind: 'fallback', reason: 'TIMEOUT' };
    }
    return { kind: 'fallback', reason: 'PROVIDER_UNAVAILABLE' };
  } finally {
    clearTimeout(timeout);
  }
}

async function runClassicFallback(
  query: string,
  city: string,
  proximityParams: ReturnType<typeof buildProximityParams>,
  reason: AssistantFallbackReason,
): Promise<AssistantSearchResponse> {
  const keyword = truncateKeyword(query, 100);
  const params = {
    keyword,
    ...(city ? { city } : {}),
    ...proximityParams,
    page: 0,
    size: CLASSIC_SIZE,
  };

  const [productsResult, artisansResult] = await Promise.allSettled([
    apiRequest<PageResponse<ProductSummary>>('/api/products', {
      params,
      timeoutMs: CLASSIC_TIMEOUT_MS,
    }),
    apiRequest<PageResponse<ArtisanPublic>>('/api/artisans', {
      params,
      timeoutMs: CLASSIC_TIMEOUT_MS,
    }),
  ]);

  const products =
    productsResult.status === 'fulfilled' && Array.isArray(productsResult.value?.content)
      ? productsResult.value.content
      : null;
  const artisans =
    artisansResult.status === 'fulfilled' && Array.isArray(artisansResult.value?.content)
      ? artisansResult.value.content
      : null;

  if (products === null && artisans === null) {
    throw new ApiError(503, ASSISTANT_UNAVAILABLE_MESSAGE);
  }

  return {
    mode: ASSISTANT_MODE_CLASSIC_FALLBACK,
    degraded: true,
    fallbackReason: reason,
    intent: 'FIND_PRODUCT_AND_SERVICE',
    appliedFilters: {
      keyword,
      ...(city ? { city } : {}),
      ...(proximityParams.radiusKm !== undefined
        ? { radiusKm: proximityParams.radiusKm }
        : {}),
    },
    products: products ?? [],
    shops: [],
    artisans: artisans ?? [],
    services: [],
  };
}

export async function searchAssistant(
  input: AssistantSearchInput,
): Promise<AssistantSearchOutcome> {
  const query = input.query.trim().slice(0, ASSISTANT_MAX_QUERY_LENGTH);
  const city = input.city ? sanitizeCity(input.city) : '';
  const proximityParams = input.proximity
    ? buildProximityParams(
        input.proximity.active,
        input.proximity.coordinates,
        input.proximity.radiusKm,
      )
    : {};
  const payload = buildPayload({ query, city, proximity: input.proximity });

  const result = await callAssistantService(payload);

  if (result.kind === 'bad_request') {
    throw new ApiError(
      400,
      'La demande est invalide. Vérifiez votre saisie et réessayez.',
    );
  }

  if (result.kind === 'ok') {
    return {
      response: result.data,
      searchedQuery: query,
      searchedCity: city,
      proximityParams,
    };
  }

  const fallback = await runClassicFallback(query, city, proximityParams, result.reason);
  return {
    response: fallback,
    searchedQuery: query,
    searchedCity: city,
    proximityParams,
  };
}
