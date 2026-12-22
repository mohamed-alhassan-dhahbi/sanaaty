import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../config/env.schema';
import { AssistantService } from './assistant.service';
import type {
  RealSearchItem,
  SpringBootSearchClient,
  SpringPage,
} from './clients/spring-boot-search.client';
import {
  AiInvalidOutputError,
  AiProviderQuotaError,
  AiProviderTimeoutError,
  type AiIntentProvider,
} from './providers/ai-intent.provider';

function emptyPage(): SpringPage<RealSearchItem> {
  return {
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
    hasNext: false,
  };
}

function pageOf(items: RealSearchItem[]): SpringPage<RealSearchItem> {
  return {
    content: items,
    page: 0,
    size: 20,
    totalElements: items.length,
    totalPages: 1,
    first: true,
    last: true,
    hasNext: false,
  };
}

function buildConfig(): ConfigService<EnvConfig, true> {
  return new ConfigService({
    NODE_ENV: 'test',
    PORT: 3001,
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'test-key',
    GEMINI_MODEL: 'gemini-2.0-flash',
    AI_REQUEST_TIMEOUT_MS: 2000,
    AI_MAX_QUERY_LENGTH: 500,
    AI_MAX_BODY_SIZE: '16kb',
    AI_RATE_LIMIT_TTL_MS: 60000,
    AI_RATE_LIMIT_MAX: 20,
    SPRING_BOOT_BASE_URL: 'http://localhost:8080',
    INTERNAL_SERVICE_API_KEY: 'test-internal-key',
  }) as ConfigService<EnvConfig, true>;
}

describe('AssistantService', () => {
  let aiProvider: jest.Mocked<AiIntentProvider>;
  let searchClient: jest.Mocked<SpringBootSearchClient>;
  let service: AssistantService;

  beforeEach(() => {
    aiProvider = {
      extractIntent: jest.fn(),
    };
    searchClient = {
      searchProducts: jest.fn().mockResolvedValue(emptyPage()),
      searchShops: jest.fn().mockResolvedValue(emptyPage()),
      searchArtisans: jest.fn().mockResolvedValue(emptyPage()),
      searchServices: jest.fn().mockResolvedValue(emptyPage()),
    } as unknown as jest.Mocked<SpringBootSearchClient>;
    service = new AssistantService(aiProvider, searchClient, buildConfig());
  });

  it('orchestrates FIND_PRODUCT_AND_SERVICE and sorts by ascending proximity', async () => {
    aiProvider.extractIntent.mockResolvedValue({
      intent: 'FIND_PRODUCT_AND_SERVICE',
      keyword: 'climatiseur',
      maximumPrice: 1200,
    });
    searchClient.searchProducts.mockResolvedValue(
      pageOf([
        { id: 'p2', name: 'Clim loin', distanceKm: 12.5 },
        { id: 'p1', name: 'Clim proche', distanceKm: 2.1 },
      ]),
    );
    searchClient.searchServices.mockResolvedValue(
      pageOf([{ id: 's1', name: 'Installateur Clim', distanceKm: 3.4 }]),
    );

    const response = await service.search({
      query: 'climatiseur avec installation max 1200 dt',
      latitude: 36.8065,
      longitude: 10.1815,
      radiusKm: 20,
    });

    expect(response.degraded).toBe(false);
    expect(response.mode).toBe('AI_ORCHESTRATED');
    expect(response.intent).toBe('FIND_PRODUCT_AND_SERVICE');
    expect(response.products.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(response.services.map((s) => s.id)).toEqual(['s1']);
  });

  it('returns clarification question without calling Spring Boot for ASK_CLARIFICATION', async () => {
    aiProvider.extractIntent.mockResolvedValue({
      intent: 'ASK_CLARIFICATION',
      clarificationQuestion: 'Quel type de réparation et dans quelle ville ?',
    });

    const response = await service.search({ query: 'j ai besoin d aide' });

    expect(response.intent).toBe('ASK_CLARIFICATION');
    expect(response.clarificationQuestion).toBe(
      'Quel type de réparation et dans quelle ville ?',
    );
    expect(searchClient.searchProducts).not.toHaveBeenCalled();
    expect(searchClient.searchArtisans).not.toHaveBeenCalled();
  });

  it('handles OUT_OF_SCOPE cleanly without calling Spring Boot', async () => {
    aiProvider.extractIntent.mockResolvedValue({ intent: 'OUT_OF_SCOPE' });

    const response = await service.search({ query: 'quelle est la météo demain' });

    expect(response.intent).toBe('OUT_OF_SCOPE');
    expect(response.products).toEqual([]);
    expect(response.artisans).toEqual([]);
    expect(searchClient.searchProducts).not.toHaveBeenCalled();
  });

  it('returns empty results without inventing items when Spring Boot finds nothing', async () => {
    aiProvider.extractIntent.mockResolvedValue({
      intent: 'FIND_SHOP',
      keyword: 'introuvable',
    });

    const response = await service.search({ query: 'boutique introuvable' });

    expect(response.degraded).toBe(false);
    expect(response.shops).toEqual([]);
    expect(response.message).toContain('Aucun résultat');
  });

  it('falls back to classic search on INVALID_AI_OUTPUT, QUOTA_EXCEEDED, and TIMEOUT', async () => {
    const cases: Array<[Error, string]> = [
      [new AiInvalidOutputError(), 'INVALID_AI_OUTPUT'],
      [new AiProviderQuotaError(), 'QUOTA_EXCEEDED'],
      [new AiProviderTimeoutError(), 'TIMEOUT'],
    ];

    searchClient.searchProducts.mockResolvedValue(pageOf([{ id: 'p-real', name: 'Perceuse' }]));
    searchClient.searchArtisans.mockResolvedValue(pageOf([{ id: 'a-real', name: 'Artisan' }]));

    for (const [error, expectedReason] of cases) {
      aiProvider.extractIntent.mockRejectedValueOnce(error);

      const response = await service.search({ query: 'perceuse', city: 'Tunis' });

      expect(response.degraded).toBe(true);
      expect(response.mode).toBe('CLASSIC_FALLBACK');
      expect(response.fallbackReason).toBe(expectedReason);
      expect(response.products[0].id).toBe('p-real');
      expect(response.artisans[0].id).toBe('a-real');
    }
  });

  it('rejects partial GPS coordinates or radius without coordinates', async () => {
    await expect(
      service.search({ query: 'plombier', latitude: 36.8 }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.search({ query: 'plombier', radiusKm: 10 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
