export type EspaceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; status: number };

interface EspaceRequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
}

export async function espaceRequest<T>(
  path: string,
  { method = "POST", body, formData }: EspaceRequestOptions = {},
): Promise<EspaceResult<T>> {
  let response: Response;
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    let payload: BodyInit | undefined;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    response = await fetch(`/api/espace/${path}`, {
      method,
      headers,
      body: payload,
    });
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Le serveur Sana3ty est momentanément injoignable.",
    };
  }

  if (response.status === 204) {
    return { ok: true, data: undefined as T };
  }

  let data: { message?: unknown } | null = null;
  try {
    data = (await response.json()) as { message?: unknown };
  } catch {
    data = null;
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      message:
        typeof data?.message === "string"
          ? data.message
          : `La demande a échoué (${response.status}).`,
    };
  }
  return { ok: true, data: (data ?? {}) as T };
}

export async function postAuthAction<T>(
  path: string,
  body: unknown,
): Promise<EspaceResult<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Le serveur Sana3ty est momentanément injoignable.",
    };
  }
  let data: { message?: unknown } | null = null;
  try {
    data = (await response.json()) as { message?: unknown };
  } catch {
    data = null;
  }
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      message:
        typeof data?.message === "string"
          ? data.message
          : `La demande a échoué (${response.status}).`,
    };
  }
  return { ok: true, data: (data ?? {}) as T };
}
