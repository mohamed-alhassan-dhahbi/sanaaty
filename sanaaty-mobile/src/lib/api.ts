import { API_URL } from '@/lib/config';

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'La requête est invalide. Vérifiez les informations saisies.',
  401: 'Votre session a expiré. Reconnectez-vous.',
  403: "Vous n’avez pas accès à cette ressource.",
  404: 'Cette ressource est introuvable.',
  409: 'Cette action est impossible dans l’état actuel.',
  429: 'Trop de tentatives. Réessayez dans quelques minutes.',
};

export function friendlyStatusMessage(status: number): string {
  if (DEFAULT_MESSAGES[status]) {
    return DEFAULT_MESSAGES[status];
  }
  if (status >= 500) {
    return 'Le service est momentanément indisponible. Réessayez plus tard.';
  }
  return 'Une erreur est survenue. Réessayez.';
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export function buildQuery(params?: Record<string, QueryValue>): string {
  if (!params) {
    return '';
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  if (/^(https?:|data:|blob:)/i.test(url)) {
    return url;
  }
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  body?: unknown;
  params?: Record<string, QueryValue>;
  timeoutMs?: number;
  preferBodyMessage?: boolean;
  errorMessages?: Partial<Record<number, string>>;
  headers?: Record<string, string>;
}

function extractBodyMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const message = (data as { message?: unknown }).message;
  if (typeof message !== 'string') {
    return null;
  }
  const trimmed = message.trim();
  return trimmed.length > 0 && trimmed.length <= 200 ? trimmed : null;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    token,
    body,
    params,
    timeoutMs = 12000,
    preferBodyMessage = false,
    errorMessages,
    headers,
  } = options;

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });

    if (response.status === 204) {
      return undefined as T;
    }

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const override = errorMessages?.[response.status];
      let message = override ?? friendlyStatusMessage(response.status);
      if (preferBodyMessage && !override) {
        message = extractBodyMessage(data) ?? message;
      }
      throw new ApiError(response.status, message);
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (timedOut || (error instanceof Error && error.name === 'AbortError')) {
      throw new ApiError(
        0,
        'Le délai de réponse est dépassé. Vérifiez votre connexion et réessayez.',
      );
    }
    throw new ApiError(
      0,
      'Impossible de contacter le service. Vérifiez votre connexion et réessayez.',
    );
  } finally {
    clearTimeout(timeout);
  }
}
