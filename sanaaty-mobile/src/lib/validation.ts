export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const RADIUS_CHOICES_KM = [5, 10, 25, 50, 100] as const;
export const DEFAULT_RADIUS_KM = 10;
export const MIN_RADIUS_KM = 0.5;
export const MAX_RADIUS_KM = 200;

function isUnsafePath(value: string): boolean {
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.startsWith('/\\') ||
    value.includes('\\')
  ) {
    return true;
  }
  if (/[\u0000-\u001F\u007F]/.test(value)) {
    return true;
  }
  return /^\/connexion(?:[/?#]|$)/i.test(value);
}

export function sanitizeNextPath(
  raw: string | string[] | undefined | null,
  fallback = '/espace',
): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 2048) {
    return fallback;
  }
  if (isUnsafePath(trimmed)) {
    return fallback;
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return fallback;
  }
  if (decoded !== trimmed && isUnsafePath(decoded)) {
    return fallback;
  }
  return trimmed;
}

export function isValidCoordinatePair(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function approximateCoordinates(coordinates: Coordinates | null): Coordinates | null {
  if (!coordinates || !isValidCoordinatePair(coordinates.latitude, coordinates.longitude)) {
    return null;
  }
  return {
    latitude: Number(coordinates.latitude.toFixed(3)),
    longitude: Number(coordinates.longitude.toFixed(3)),
  };
}

export function isValidRadiusKm(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= MIN_RADIUS_KM &&
    value <= MAX_RADIUS_KM
  );
}

export function clampRadiusKm(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_RADIUS_KM;
  }
  const clamped = Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, numeric));
  return Math.round(clamped * 10) / 10;
}

export interface ProximityParams {
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

export function buildProximityParams(
  active: boolean,
  coordinates: Coordinates | null,
  radiusKm: number,
): ProximityParams {
  if (!active) {
    return {};
  }
  const approximate = approximateCoordinates(coordinates);
  if (!approximate) {
    return {};
  }
  return {
    latitude: approximate.latitude,
    longitude: approximate.longitude,
    radiusKm: clampRadiusKm(radiusKm),
  };
}

export function truncateKeyword(value: string, maxLength = 100): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeCity(value: string, maxLength = 100): string {
  return value.trim().slice(0, maxLength);
}
