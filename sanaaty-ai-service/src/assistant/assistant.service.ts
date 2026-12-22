import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../config/env.schema';
import {
  SpringBootSearchClient,
  type RealSearchItem,
} from './clients/spring-boot-search.client';
import type { AssistantSearchRequestDto } from './dto/assistant-search-request.dto';
import {
  AI_INTENT_PROVIDER,
  AiInvalidOutputError,
  AiProviderQuotaError,
  AiProviderTimeoutError,
  AiProviderUnavailableError,
  type AiIntentProvider,
  type FallbackReason,
} from './providers/ai-intent.provider';
import {
  sanitizeUserQuery,
  type AssistantIntent,
  type ParsedIntent,
} from './schemas/assistant-intent.schema';

export interface AssistantSearchResponse {
  mode: 'AI_ORCHESTRATED' | 'CLASSIC_FALLBACK';
  degraded: boolean;
  fallbackReason?: FallbackReason;
  intent: AssistantIntent;
  clarificationQuestion?: string;
  message?: string;
  appliedFilters: Record<string, unknown>;
  products: RealSearchItem[];
  shops: RealSearchItem[];
  artisans: RealSearchItem[];
  services: RealSearchItem[];
}

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    @Inject(AI_INTENT_PROVIDER)
    private readonly aiProvider: AiIntentProvider,
    private readonly searchClient: SpringBootSearchClient,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  async search(request: AssistantSearchRequestDto): Promise<AssistantSearchResponse> {
    this.validateCoordinates(request);

    const maxQueryLength = this.config.get('AI_MAX_QUERY_LENGTH', { infer: true });
    const sanitizedQuery = sanitizeUserQuery(request.query, maxQueryLength);
    if (!sanitizedQuery) {
      throw new BadRequestException('query must not be empty.');
    }

    const page = request.page ?? 0;
    const size = request.size ?? 20;

    let parsed: ParsedIntent;
    try {
      parsed = await this.aiProvider.extractIntent({
        query: sanitizedQuery,
        city: request.city?.trim() || undefined,
      });
    } catch (error) {
      const reason = this.classifyFallbackReason(error);
      this.logger.warn(`Assistant falling back to classic search (${reason})`);
      return this.runClassicFallback(request, sanitizedQuery, reason, page, size);
    }

    if (parsed.intent === 'ASK_CLARIFICATION') {
      return {
        mode: 'AI_ORCHESTRATED',
        degraded: false,
        intent: 'ASK_CLARIFICATION',
        clarificationQuestion:
          parsed.clarificationQuestion ??
          'Pouvez-vous préciser le produit, le service, votre budget ou votre ville ?',
        appliedFilters: {},
        products: [],
        shops: [],
        artisans: [],
        services: [],
      };
    }

    if (parsed.intent === 'OUT_OF_SCOPE') {
      return {
        mode: 'AI_ORCHESTRATED',
        degraded: false,
        intent: 'OUT_OF_SCOPE',
        message:
          'Je peux vous aider à trouver des produits, boutiques, artisans ou services sur Sana3ty.',
        appliedFilters: {},
        products: [],
        shops: [],
        artisans: [],
        services: [],
      };
    }

    const effectiveKeyword = parsed.keyword ?? parsed.category;
    const effectiveCity = request.city?.trim() || parsed.city;
    const effectiveRadius =
      request.latitude !== undefined && request.longitude !== undefined
        ? (request.radiusKm ?? parsed.radiusKm)
        : undefined;

    const commonGeo = {
      city: effectiveCity,
      latitude: request.latitude,
      longitude: request.longitude,
      radiusKm: effectiveRadius,
      page,
      size,
    };

    const appliedFilters: Record<string, unknown> = {
      keyword: effectiveKeyword,
      brand: parsed.brand,
      condition: parsed.condition,
      minimumPrice: parsed.minimumPrice,
      maximumPrice: parsed.maximumPrice,
      city: effectiveCity,
      radiusKm: effectiveRadius,
    };

    let products: RealSearchItem[] = [];
    let shops: RealSearchItem[] = [];
    let artisans: RealSearchItem[] = [];
    let services: RealSearchItem[] = [];

    switch (parsed.intent) {
      case 'FIND_PRODUCT': {
        const res = await this.searchClient.searchProducts({
          ...commonGeo,
          keyword: effectiveKeyword,
          brand: parsed.brand,
          condition: parsed.condition,
          minimumPrice: parsed.minimumPrice,
          maximumPrice: parsed.maximumPrice,
        });
        products = this.rankByProximity(res.content);
        break;
      }
      case 'FIND_SHOP': {
        const res = await this.searchClient.searchShops({
          ...commonGeo,
          keyword: effectiveKeyword,
        });
        shops = this.rankByProximity(res.content);
        break;
      }
      case 'FIND_ARTISAN': {
        const res = await this.searchClient.searchArtisans({
          ...commonGeo,
          keyword: effectiveKeyword,
        });
        artisans = this.rankByProximity(res.content);
        break;
      }
      case 'FIND_SERVICE': {
        const res = await this.searchClient.searchServices({
          ...commonGeo,
          keyword: effectiveKeyword,
        });
        services = this.rankByProximity(res.content);
        break;
      }
      case 'FIND_PRODUCT_AND_SERVICE': {
        const [productRes, serviceRes] = await Promise.all([
          this.searchClient.searchProducts({
            ...commonGeo,
            keyword: effectiveKeyword,
            brand: parsed.brand,
            condition: parsed.condition,
            minimumPrice: parsed.minimumPrice,
            maximumPrice: parsed.maximumPrice,
          }),
          this.searchClient.searchServices({
            ...commonGeo,
            keyword: effectiveKeyword,
          }),
        ]);
        products = this.rankByProximity(productRes.content);
        services = this.rankByProximity(serviceRes.content);
        break;
      }
    }

    const totalFound =
      products.length + shops.length + artisans.length + services.length;

    return {
      mode: 'AI_ORCHESTRATED',
      degraded: false,
      intent: parsed.intent,
      message:
        totalFound === 0
          ? 'Aucun résultat trouvé pour ces critères. Essayez d’élargir la zone ou de modifier votre recherche.'
          : undefined,
      appliedFilters,
      products,
      shops,
      artisans,
      services,
    };
  }

  private async runClassicFallback(
    request: AssistantSearchRequestDto,
    query: string,
    reason: FallbackReason,
    page: number,
    size: number,
  ): Promise<AssistantSearchResponse> {
    const keyword = query.slice(0, 100);
    const city = request.city?.trim() || undefined;
    const radiusKm =
      request.latitude !== undefined && request.longitude !== undefined
        ? request.radiusKm
        : undefined;

    const [productRes, artisanRes] = await Promise.all([
      this.searchClient.searchProducts({
        keyword,
        city,
        latitude: request.latitude,
        longitude: request.longitude,
        radiusKm,
        page,
        size,
      }),
      this.searchClient.searchArtisans({
        keyword,
        city,
        latitude: request.latitude,
        longitude: request.longitude,
        radiusKm,
        page,
        size,
      }),
    ]);

    const products = this.rankByProximity(productRes.content);
    const artisans = this.rankByProximity(artisanRes.content);

    return {
      mode: 'CLASSIC_FALLBACK',
      degraded: true,
      fallbackReason: reason,
      intent: 'FIND_PRODUCT_AND_SERVICE',
      message:
        'L’assistant IA est temporairement indisponible. Voici les résultats de la recherche classique.',
      appliedFilters: { keyword, city, radiusKm },
      products,
      shops: [],
      artisans,
      services: [],
    };
  }

  // Preserves Spring Boot relevance order when distances are unavailable;
  // sorts by ascending distanceKm when all items have a computable distance.
  private rankByProximity(items: RealSearchItem[]): RealSearchItem[] {
    if (items.length <= 1) {
      return items;
    }
    const allHaveDistance = items.every(
      (item) => typeof item.distanceKm === 'number' && Number.isFinite(item.distanceKm),
    );
    if (!allHaveDistance) {
      return items;
    }
    return [...items].sort((a, b) => (a.distanceKm as number) - (b.distanceKm as number));
  }

  private validateCoordinates(request: AssistantSearchRequestDto): void {
    const hasLat = request.latitude !== undefined;
    const hasLon = request.longitude !== undefined;
    if (hasLat !== hasLon) {
      throw new BadRequestException('latitude and longitude must both be provided.');
    }
    if (request.radiusKm !== undefined && !hasLat) {
      throw new BadRequestException('radiusKm requires latitude and longitude.');
    }
  }

  private classifyFallbackReason(error: unknown): FallbackReason {
    if (error instanceof AiProviderTimeoutError) {
      return 'TIMEOUT';
    }
    if (error instanceof AiProviderQuotaError) {
      return 'QUOTA_EXCEEDED';
    }
    if (error instanceof AiInvalidOutputError) {
      return 'INVALID_AI_OUTPUT';
    }
    if (error instanceof AiProviderUnavailableError) {
      return 'PROVIDER_UNAVAILABLE';
    }
    return 'PROVIDER_UNAVAILABLE';
  }
}
