import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "@/lib/types";

export const SESSION_COOKIE = "sanaaty_session";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export interface Session {
  token: string;
  user: SessionUser;
}

const DEFAULT_NEXT_PATH = "/espace";
const ROLES: UserRole[] = ["CUSTOMER", "ARTISAN", "ADMIN"];

export function encodeSession(session: Session): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function decodeSession(raw: string | undefined): Session | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    );
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const candidate = parsed as {
      token?: unknown;
      user?: Partial<Record<keyof SessionUser, unknown>>;
    };
    const user = candidate.user;
    if (
      typeof candidate.token !== "string" ||
      candidate.token.length === 0 ||
      !user ||
      typeof user.id !== "string" ||
      typeof user.firstName !== "string" ||
      typeof user.lastName !== "string" ||
      typeof user.role !== "string" ||
      !ROLES.includes(user.role as UserRole)
    ) {
      return null;
    }
    return {
      token: candidate.token,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role as UserRole,
      },
    };
  } catch {
    return null;
  }
}

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

export function sanitizeNextPath(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    !value ||
    value.length > 2048 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(value) ||
    value.startsWith("/connexion")
  ) {
    return DEFAULT_NEXT_PATH;
  }
  try {
    const url = new URL(value, "http://sanaaty.local");
    if (url.origin !== "http://sanaaty.local") {
      return DEFAULT_NEXT_PATH;
    }
  } catch {
    return DEFAULT_NEXT_PATH;
  }
  return value;
}
