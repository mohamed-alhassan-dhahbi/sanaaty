import { NextResponse, type NextRequest } from "next/server";

import { API_SERVER_URL, buildQuery } from "@/lib/api";
import {
  CLASSIC_FALLBACK_MESSAGE,
  isAssistantSearchResponse,
  type AssistantFallbackReason,
  type AssistantSearchResponse,
  type AssistantIntent,
} from "@/lib/assistant";
import type { ArtisanPublic, ProductSummary } from "@/lib/types";

const AI_SERVICE_URL = (process.env.AI_SERVICE_URL ?? "http://localhost:3001").replace(/\/$/, "");
const AI_TIMEOUT_MS = 10_000;
const CLASSIC_TIMEOUT_MS = 8_000;
const MAX_QUERY_LENGTH = 500;
const MAX_CITY_LENGTH = 100;
const CLASSIC_PAGE_SIZE = 20;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface AssistantSearchInput {
  query: string;
  city?: string;
}

type AiOutcome =
  | { kind: "ok"; data: AssistantSearchResponse }
  | { kind: "bad_request" }
  | { kind: "fallback"; reason: AssistantFallbackReason };

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE_HEADERS });
}

function parseInput(body: unknown): AssistantSearchInput | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }

  const rawQuery = (body as { query?: unknown }).query;
  if (typeof rawQuery !== "string") {
    return null;
  }
  const query = rawQuery.trim();
  if (query.length === 0 || query.length > MAX_QUERY_LENGTH) {
    return null;
  }

  const rawCity = (body as { city?: unknown }).city;
  if (rawCity !== undefined && rawCity !== null && typeof rawCity !== "string") {
    return null;
  }
  const city = typeof rawCity === "string" ? rawCity.trim() : "";
  if (city.length > MAX_CITY_LENGTH) {
    return null;
  }

  return { query, city: city.length > 0 ? city : undefined };
}

async function callAiService(input: AssistantSearchInput): Promise<AiOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/api/assistant/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
      signal: controller.signal,
    });

    if (response.status === 400) {
      // Consume the body so the connection can be released.
      await response.text().catch(() => undefined);
      return { kind: "bad_request" };
    }

    if (!response.ok) {
      return {
        kind: "fallback",
        reason: response.status === 429 ? "QUOTA_EXCEEDED" : "PROVIDER_UNAVAILABLE",
      };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return { kind: "fallback", reason: "INVALID_AI_OUTPUT" };
    }

    if (!isAssistantSearchResponse(payload)) {
      return { kind: "fallback", reason: "INVALID_AI_OUTPUT" };
    }

    return { kind: "ok", data: payload };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    return { kind: "fallback", reason: isAbort ? "TIMEOUT" : "PROVIDER_UNAVAILABLE" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchClassicPage<T>(path: string, keyword: string, city?: string): Promise<T[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLASSIC_TIMEOUT_MS);

  try {
    const url = `${API_SERVER_URL}${path}${buildQuery({
      keyword,
      city,
      page: 0,
      size: CLASSIC_PAGE_SIZE,
    })}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error("Classic search failed");
    }

    const payload: unknown = await response.json();
    const content = (payload as { content?: unknown }).content;
    if (!Array.isArray(content)) {
      throw new Error("Invalid classic search payload");
    }
    return content as T[];
  } finally {
    clearTimeout(timer);
  }
}

async function classicFallback(
  query: string,
  city: string | undefined,
  reason: AssistantFallbackReason,
): Promise<AssistantSearchResponse | null> {
  const keyword = query.slice(0, 100);
  const [productsResult, artisansResult] = await Promise.allSettled([
    fetchClassicPage<ProductSummary>("/api/products", keyword, city),
    fetchClassicPage<ArtisanPublic>("/api/artisans", keyword, city),
  ]);

  const products = productsResult.status === "fulfilled" ? productsResult.value : null;
  const artisans = artisansResult.status === "fulfilled" ? artisansResult.value : null;
  if (products === null && artisans === null) {
    return null;
  }

  const intent: AssistantIntent = "FIND_PRODUCT_AND_SERVICE";
  return {
    mode: "CLASSIC_FALLBACK",
    degraded: true,
    fallbackReason: reason,
    intent,
    message: CLASSIC_FALLBACK_MESSAGE,
    appliedFilters: {
      keyword,
      ...(city ? { city } : {}),
    },
    products: products ?? [],
    shops: [],
    artisans: artisans ?? [],
    services: [],
  };
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Requête invalide.", 400);
  }

  const input = parseInput(body);
  if (!input) {
    return jsonError(
      "Décrivez votre recherche en quelques mots (500 caractères maximum).",
      400,
    );
  }

  const outcome = await callAiService(input);
  if (outcome.kind === "ok") {
    return NextResponse.json(outcome.data, { headers: NO_STORE_HEADERS });
  }
  if (outcome.kind === "bad_request") {
    return jsonError("La demande n’a pas pu être comprise. Reformulez votre recherche.", 400);
  }

  const fallback = await classicFallback(input.query, input.city, outcome.reason);
  if (!fallback) {
    return jsonError(
      "L’assistant et la recherche classique sont momentanément indisponibles. Réessayez plus tard.",
      503,
    );
  }

  return NextResponse.json(fallback, { headers: NO_STORE_HEADERS });
}
