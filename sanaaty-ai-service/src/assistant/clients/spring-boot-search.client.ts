import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.schema';

export interface SpringPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
}

export interface ProductSearchFilters {
  keyword?: string;
  brand?: string;
  condition?: 'NEUF' | 'OCCASION';
  minimumPrice?: number;
  maximumPrice?: number;
  city?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  page: number;
  size: number;
}

export interface ShopSearchFilters {
  keyword?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  page: number;
  size: number;
}

export interface ArtisanSearchFilters {
  keyword?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  page: number;
  size: number;
}

export type RealSearchItem = Record<string, unknown> & {
  id?: string;
  distanceKm?: number | null;
};

@Injectable()
export class SpringBootSearchClient {
  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  searchProducts(filters: ProductSearchFilters): Promise<SpringPage<RealSearchItem>> {
    return this.get('/api/internal/search/products', filters);
  }

  searchShops(filters: ShopSearchFilters): Promise<SpringPage<RealSearchItem>> {
    return this.get('/api/internal/search/shops', filters);
  }

  searchArtisans(filters: ArtisanSearchFilters): Promise<SpringPage<RealSearchItem>> {
    return this.get('/api/internal/search/artisans', filters);
  }

  searchServices(filters: ArtisanSearchFilters): Promise<SpringPage<RealSearchItem>> {
    return this.get('/api/internal/search/services', filters);
  }

  private async get(
    path: string,
    params: object,
  ): Promise<SpringPage<RealSearchItem>> {
    const baseUrl = this.config.get('SPRING_BOOT_BASE_URL', { infer: true });
    const apiKey = this.config.get('INTERNAL_SERVICE_API_KEY', { infer: true });
    const timeoutMs = this.config.get('AI_REQUEST_TIMEOUT_MS', { infer: true });

    if (!apiKey || apiKey === 'REPLACE_WITH_INTERNAL_SERVICE_API_KEY') {
      throw new ServiceUnavailableException(
        'Internal search service credentials are not configured.',
      );
    }

    const url = new URL(path, baseUrl);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'X-Internal-Service-Key': apiKey,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new ServiceUnavailableException(
          `Upstream search service returned HTTP ${response.status}.`,
        );
      }

      return (await response.json()) as SpringPage<RealSearchItem>;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException('Upstream search service is unavailable.');
    } finally {
      clearTimeout(timer);
    }
  }
}
