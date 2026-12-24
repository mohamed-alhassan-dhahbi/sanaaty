import { redirect } from "next/navigation";
import { apiGet, ApiError } from "@/lib/api";
import { readSession, type Session } from "@/lib/session";
import type {
  Favorite,
  FavoriteTargetType,
  ShopPrivate,
  UserProfile,
  UserRole,
} from "@/lib/types";

export function loginHref(nextPath: string): string {
  return `/connexion?next=${encodeURIComponent(nextPath)}`;
}

export function isShopCapableRole(role: UserRole): boolean {
  return role === "CUSTOMER" || role === "ARTISAN";
}

export type EspaceContext =
  | { ok: true; session: Session; profile: UserProfile }
  | { ok: false; message: string };

export async function loadEspace(nextPath: string): Promise<EspaceContext> {
  const session = await readSession();
  if (!session) {
    redirect(loginHref(nextPath));
  }
  try {
    const profile = await apiGet<UserProfile>(
      "/api/users/me",
      {},
      session.token,
    );
    return { ok: true, session, profile };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref(nextPath));
    }
    return {
      ok: false,
      message:
        "Impossible de charger votre espace pour le moment. Réessayez plus tard.",
    };
  }
}

export async function loadAdmin(nextPath: string): Promise<EspaceContext> {
  const context = await loadEspace(nextPath);
  if (context.ok && context.session.user.role !== "ADMIN") {
    redirect("/espace");
  }
  return context;
}

export function redirectIfUnauthorized(error: unknown, nextPath: string): void {
  if (error instanceof ApiError && error.status === 401) {
    redirect(loginHref(nextPath));
  }
}

export function espaceErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export async function getShopOrNull(
  token: string,
): Promise<ShopPrivate | null> {
  try {
    return await apiGet<ShopPrivate>("/api/shops/me", {}, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function loadFavoriteId(
  token: string | undefined,
  targetType: FavoriteTargetType,
  targetId: string,
): Promise<string | null> {
  if (!token) {
    return null;
  }
  try {
    const favorites = await apiGet<Favorite[]>("/api/favorites", {}, token);
    return (
      favorites.find(
        (favorite) =>
          favorite.targetType === targetType &&
          favorite.targetId === targetId,
      )?.id ?? null
    );
  } catch {
    return null;
  }
}
