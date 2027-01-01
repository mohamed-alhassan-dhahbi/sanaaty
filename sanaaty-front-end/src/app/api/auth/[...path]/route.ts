import { NextResponse, type NextRequest } from "next/server";
import { apiFetch, ApiError } from "@/lib/api";
import {
  encodeSession,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "@/lib/session";
import type { SessionUser, UserRole } from "@/lib/types";

const ALLOWED_ACTIONS = new Set([
  "register/customer",
  "register/artisan",
  "email/verify",
  "email/resend",
  "password/forgot",
  "password/reset",
]);

const ROLES: UserRole[] = ["CUSTOMER", "ARTISAN", "ADMIN"];

function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function jsonError(message: string, status: number): NextResponse {
  return noStore(NextResponse.json({ message }, { status }));
}

async function readJsonObject(
  response: Response,
): Promise<Record<string, unknown> | null> {
  try {
    const data: unknown = await response.json();
    return data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function backendErrorMessage(
  action: string,
  status: number,
  data: Record<string, unknown> | null,
): string {
  const backendMessage =
    typeof data?.message === "string" ? data.message : null;
  if (status === 400) {
    if (
      (action === "email/verify" ||
        action === "password/reset" ||
        action === "register/artisan") &&
      backendMessage
    ) {
      return backendMessage;
    }
    return "Vérifiez les champs saisis.";
  }
  if (status === 401) {
    return action === "login"
      ? "Identifiants invalides ou compte non vérifié ou suspendu."
      : "Authentification requise.";
  }
  if (status === 403) {
    return backendMessage ?? "Accès refusé.";
  }
  if (status === 409) {
    return "Un compte existe déjà avec ces informations.";
  }
  if (status === 429) {
    return "Trop de tentatives. Réessayez dans quelques instants.";
  }
  if (status >= 500) {
    return "Le service d’authentification est momentanément indisponible. Réessayez plus tard.";
  }
  return "La demande n’a pas pu aboutir.";
}

async function forwardAuthAction(
  action: string,
  body: Record<string, unknown>,
): Promise<NextResponse> {
  let backendResponse: Response;
  try {
    backendResponse = await apiFetch(`/api/auth/${action}`, {
      method: "POST",
      body,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return jsonError(error.message, 503);
    }
    return jsonError(
      "Le service d’authentification est momentanément indisponible.",
      503,
    );
  }

  const data = await readJsonObject(backendResponse);
  if (!backendResponse.ok) {
    const status =
      backendResponse.status >= 500 ? 503 : backendResponse.status;
    return jsonError(
      backendErrorMessage(action, backendResponse.status, data),
      status,
    );
  }
  const message =
    typeof data?.message === "string"
      ? data.message
      : "Opération effectuée.";
  return noStore(NextResponse.json({ message }, { status: backendResponse.status }));
}

async function handleLogin(
  body: Record<string, unknown>,
): Promise<NextResponse> {
  let backendResponse: Response;
  try {
    backendResponse = await apiFetch("/api/auth/login", {
      method: "POST",
      body,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return jsonError(error.message, 503);
    }
    return jsonError(
      "Le service d’authentification est momentanément indisponible.",
      503,
    );
  }

  const data = await readJsonObject(backendResponse);
  if (!backendResponse.ok) {
    const status =
      backendResponse.status >= 500 ? 503 : backendResponse.status;
    return jsonError(
      backendErrorMessage("login", backendResponse.status, data),
      status,
    );
  }

  const accessToken =
    typeof data?.accessToken === "string" ? data.accessToken : null;
  const role = typeof data?.role === "string" ? data.role : null;
  if (
    !accessToken ||
    typeof data?.id !== "string" ||
    typeof data.firstName !== "string" ||
    typeof data.lastName !== "string" ||
    !role ||
    !ROLES.includes(role as UserRole)
  ) {
    return jsonError("Réponse d’authentification invalide.", 502);
  }

  const user: SessionUser = {
    id: data.id,
    firstName: data.firstName,
    lastName: data.lastName,
    role: role as UserRole,
  };
  const sessionResponse = noStore(NextResponse.json({ user }, { status: 200 }));
  sessionResponse.cookies.set(
    SESSION_COOKIE,
    encodeSession({ token: accessToken, user }),
    SESSION_COOKIE_OPTIONS,
  );
  return sessionResponse;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await params;
  const action = path.join("/");
  if (action !== "login" && !ALLOWED_ACTIONS.has(action)) {
    return jsonError("Action d’authentification inconnue.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Requête invalide.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Requête invalide.", 400);
  }

  if (action === "login") {
    return handleLogin(body as Record<string, unknown>);
  }
  return forwardAuthAction(action, body as Record<string, unknown>);
}
