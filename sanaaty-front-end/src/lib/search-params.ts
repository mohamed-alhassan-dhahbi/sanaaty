export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SearchParams = Record<string, string | string[] | undefined>;

export type FilterValues = Record<string, string | number | undefined>;

function single(params: SearchParams, key: string): string | undefined {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function readParam(params: SearchParams, key: string): string | undefined {
  return single(params, key);
}

export function readUuidParam(
  params: SearchParams,
  key: string,
): string | undefined {
  const value = single(params, key);
  return value && UUID_PATTERN.test(value) ? value : undefined;
}

export function readEnumParam<T extends string>(
  params: SearchParams,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = single(params, key);
  return value && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

export function readNumberParam(
  params: SearchParams,
  key: string,
): number | undefined {
  const value = single(params, key);
  if (!value) {
    return undefined;
  }
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function readPageParam(params: SearchParams): number {
  const value = single(params, "page");
  if (!value) {
    return 0;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}
