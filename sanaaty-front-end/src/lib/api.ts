export const API_PUBLIC_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8082"
).replace(/\/$/, "");

export const API_SERVER_URL = (
  process.env.API_INTERNAL_URL ?? API_PUBLIC_URL
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type QueryValue = string | number | boolean | null | undefined;

export function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") {
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  token?: string;
  params?: Record<string, QueryValue>;
}

export async function apiFetch(
  path: string,
  { method = "GET", body, token, params = {} }: ApiFetchOptions = {},
): Promise<Response> {
  const url = `${API_SERVER_URL}${path}${buildQuery(params)}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let payload: string | undefined;
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  try {
    return await fetch(url, {
      method,
      cache: "no-store",
      headers,
      body: payload,
    });
  } catch {
    throw new ApiError(0, "Le serveur Sana3ty est momentanément injoignable.");
  }
}

export async function apiGet<T>(
  path: string,
  params: Record<string, QueryValue> = {},
  token?: string,
): Promise<T> {
  const response = await apiFetch(path, { params, token });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Le serveur Sana3ty a renvoyé une erreur (${response.status}).`,
    );
  }
  return (await response.json()) as T;
}

export function mediaUrl(path: string): string {
  return `${API_PUBLIC_URL}${path}`;
}
