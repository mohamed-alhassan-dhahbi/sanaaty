import type { ArtisanPublic, ProductSummary, ShopPublic } from "@/lib/types";

export const ASSISTANT_INTENTS = [
  "FIND_PRODUCT",
  "FIND_SHOP",
  "FIND_ARTISAN",
  "FIND_SERVICE",
  "FIND_PRODUCT_AND_SERVICE",
  "ASK_CLARIFICATION",
  "OUT_OF_SCOPE",
] as const;

export type AssistantIntent = (typeof ASSISTANT_INTENTS)[number];

export const ASSISTANT_FALLBACK_REASONS = [
  "TIMEOUT",
  "QUOTA_EXCEEDED",
  "INVALID_AI_OUTPUT",
  "PROVIDER_UNAVAILABLE",
] as const;

export type AssistantFallbackReason = (typeof ASSISTANT_FALLBACK_REASONS)[number];

export const ASSISTANT_MODE_CLASSIC_FALLBACK = "CLASSIC_FALLBACK";
export const ASSISTANT_MODE_AI_ORCHESTRATED = "AI_ORCHESTRATED";

export interface AssistantSearchResponse {
  mode: typeof ASSISTANT_MODE_AI_ORCHESTRATED | typeof ASSISTANT_MODE_CLASSIC_FALLBACK;
  degraded: boolean;
  fallbackReason?: AssistantFallbackReason;
  intent: AssistantIntent;
  clarificationQuestion?: string;
  message?: string;
  appliedFilters: Record<string, unknown>;
  products: ProductSummary[];
  shops: ShopPublic[];
  artisans: ArtisanPublic[];
  services: ArtisanPublic[];
}

export const CLASSIC_FALLBACK_MESSAGE =
  "L’assistant IA est temporairement indisponible. Voici les résultats de la recherche classique.";

export const OUT_OF_SCOPE_MESSAGE =
  "Je peux vous aider à trouver des produits, boutiques, artisans ou services sur Sana3ty.";

export const NO_RESULTS_MESSAGE =
  "Aucun résultat trouvé pour ces critères. Essayez d’élargir la zone ou de modifier votre recherche.";

export const ASSISTANT_FALLBACK_REASON_LABELS: Record<AssistantFallbackReason, string> = {
  TIMEOUT: "délai de réponse dépassé",
  QUOTA_EXCEEDED: "quota du fournisseur IA atteint",
  INVALID_AI_OUTPUT: "réponse du fournisseur IA invalide",
  PROVIDER_UNAVAILABLE: "fournisseur IA indisponible",
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isResultItemList(value: unknown): value is Array<Record<string, unknown>> {
  return (
    Array.isArray(value) &&
    value.every((item) => isObject(item) && isString(item.id) && item.id.length > 0)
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
    typeof value.degraded === "boolean" &&
    validIntent &&
    validFallbackReason &&
    (value.clarificationQuestion === undefined || value.clarificationQuestion === null || isString(value.clarificationQuestion)) &&
    (value.message === undefined || value.message === null || isString(value.message)) &&
    isObject(value.appliedFilters) &&
    isResultItemList(value.products) &&
    isResultItemList(value.shops) &&
    isResultItemList(value.artisans) &&
    isResultItemList(value.services)
  );
}
