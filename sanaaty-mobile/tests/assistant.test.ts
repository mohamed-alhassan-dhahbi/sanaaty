import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSISTANT_MODE_AI_ORCHESTRATED,
  ASSISTANT_MODE_CLASSIC_FALLBACK,
  CLASSIC_FALLBACK_MESSAGE,
  isAssistantSearchResponse,
  searchAssistant,
} from '../src/lib/assistant';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const validResponse = {
  mode: ASSISTANT_MODE_AI_ORCHESTRATED,
  degraded: false,
  intent: 'FIND_PRODUCT',
  appliedFilters: { keyword: 'perceuse' },
  products: [{ id: 'p1' }],
  shops: [],
  artisans: [],
  services: [],
};

test('isAssistantSearchResponse validates required contract fields', () => {
  assert.equal(isAssistantSearchResponse(validResponse), true);
  assert.equal(isAssistantSearchResponse({ ...validResponse, mode: 'OTHER' }), false);
  assert.equal(isAssistantSearchResponse({ ...validResponse, products: [{}] }), false);
  assert.equal(isAssistantSearchResponse({ ...validResponse, appliedFilters: null }), false);
  assert.equal(isAssistantSearchResponse({ ...validResponse, fallbackReason: 'NOPE' }), false);
});

test('searchAssistant returns AI response with rounded proximity payload', async () => {
  let capturedBody: Record<string, unknown> | null = null;
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    capturedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
    return jsonResponse(validResponse);
  }) as typeof fetch;

  const outcome = await searchAssistant({
    query: '  perceuse occasion  ',
    city: 'Tunis',
    proximity: {
      active: true,
      coordinates: { latitude: 36.806494, longitude: 10.181531 },
      radiusKm: 500,
    },
  });

  assert.equal(outcome.response.mode, ASSISTANT_MODE_AI_ORCHESTRATED);
  assert.equal(outcome.response.products.length, 1);
  assert.deepEqual(capturedBody, {
    query: 'perceuse occasion',
    city: 'Tunis',
    latitude: 36.806,
    longitude: 10.182,
    radiusKm: 200,
  });
});

test('searchAssistant falls back to classic public search when AI is unavailable', async () => {
  const requestedUrls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requestedUrls.push(url);
    if (url.includes('/api/assistant/search')) {
      return jsonResponse({ message: 'down' }, 503);
    }
    if (url.includes('/api/products')) {
      return jsonResponse({ content: [{ id: 'prod-1' }], totalPages: 1, hasNext: false });
    }
    if (url.includes('/api/artisans')) {
      return jsonResponse({ content: [{ id: 'artisan-1' }], totalPages: 1, hasNext: false });
    }
    return jsonResponse({ message: 'not found' }, 404);
  }) as typeof fetch;

  const outcome = await searchAssistant({
    query: 'plombier',
    city: 'Sfax',
    proximity: { active: false, coordinates: null, radiusKm: 10 },
  });

  assert.equal(outcome.response.mode, ASSISTANT_MODE_CLASSIC_FALLBACK);
  assert.equal(outcome.response.degraded, true);
  assert.equal(outcome.response.fallbackReason, 'PROVIDER_UNAVAILABLE');
  assert.equal(outcome.response.products.length, 1);
  assert.equal(outcome.response.artisans.length, 1);
  const classicUrls = requestedUrls.filter((url) => !url.includes('/api/assistant/search'));
  assert.equal(classicUrls.length, 2);
  assert.ok(classicUrls.every((url) => !url.includes('latitude')));
  assert.ok(classicUrls.some((url) => url.includes('keyword=plombier')));
  assert.ok(classicUrls.some((url) => url.includes('city=Sfax')));
});

test('searchAssistant reports classic fallback as unavailable when both public calls fail', async () => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/assistant/search')) {
      return jsonResponse({}, 503);
    }
    return jsonResponse({}, 500);
  }) as typeof fetch;

  await assert.rejects(
    () => searchAssistant({ query: 'tapis', city: '' }),
    (error: unknown) => {
      assert.equal((error as { status?: number }).status, 503);
      assert.equal((error as Error).message.length > 0, true);
      assert.ok(CLASSIC_FALLBACK_MESSAGE.length > 0);
      return true;
    },
  );
});
