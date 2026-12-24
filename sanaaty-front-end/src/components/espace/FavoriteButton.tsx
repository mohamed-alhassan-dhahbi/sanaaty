"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { espaceRequest } from "@/lib/espace-client";
import type { Favorite, FavoriteTargetType } from "@/lib/types";

interface FavoriteButtonProps {
  targetType: FavoriteTargetType;
  targetId: string;
  initialFavoriteId: string | null;
  canFavorite: boolean;
  anonymous?: boolean;
}

export function FavoriteButton({
  targetType,
  targetId,
  initialFavoriteId,
  canFavorite,
  anonymous = false,
}: FavoriteButtonProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const [favoriteId, setFavoriteId] = useState<string | null>(
    initialFavoriteId,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  if (!canFavorite) {
    if (!anonymous) {
      return null;
    }
    const loginHref = `/connexion?next=${encodeURIComponent(pathname)}`;
    return (
      <Link href={loginHref} className={SECONDARY_LINK_CLASSES}>
        ☆ Connectez-vous pour ajouter aux favoris
      </Link>
    );
  }

  async function handleToggle() {
    setBusy(true);
    setError(null);
    setSessionExpired(false);
    if (favoriteId) {
      const result = await espaceRequest<unknown>(
        `favorites/${favoriteId}`,
        { method: "DELETE" },
      );
      setBusy(false);
      if (!result.ok) {
        if (result.status === 401) {
          setSessionExpired(true);
        } else {
          setError(result.message);
        }
        return;
      }
      setFavoriteId(null);
      router.refresh();
      return;
    }
    const result = await espaceRequest<Favorite>("favorites", {
      method: "POST",
      body: { targetType, targetId },
    });
    setBusy(false);
    if (!result.ok) {
      if (result.status === 401) {
        setSessionExpired(true);
      } else {
        setError(result.message);
      }
      return;
    }
    setFavoriteId(result.data?.id ?? "refresh");
    router.refresh();
  }

  const loginHref = `/connexion?next=${encodeURIComponent(pathname)}`;

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={favoriteId ? "primary" : "outline"}
        disabled={busy}
        aria-pressed={favoriteId !== null}
        onClick={handleToggle}
      >
        {busy
          ? "Enregistrement…"
          : favoriteId
            ? "★ Retirer des favoris"
            : "☆ Ajouter aux favoris"}
      </Button>
      {error && (
        <p role="alert" className="text-caption text-red-800">
          {error}
        </p>
      )}
      {sessionExpired && (
        <p role="alert" className="text-caption text-red-800">
          Votre session a expiré.{" "}
          <Link href={loginHref} className="font-medium underline">
            Reconnectez-vous
          </Link>
          .
        </p>
      )}
    </div>
  );
}
