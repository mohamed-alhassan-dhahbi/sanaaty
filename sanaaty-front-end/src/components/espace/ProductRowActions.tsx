"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import type {
  ProductModerationStatus,
  ProductPublicationStatus,
} from "@/lib/types";

type ProductAction = "pause" | "reactivate" | "mark-sold";

export function ProductRowActions({
  productId,
  status,
  moderationStatus,
  shopSuspended,
}: {
  productId: string;
  status: ProductPublicationStatus;
  moderationStatus: ProductModerationStatus;
  shopSuspended: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace/annonces";
  const [busy, setBusy] = useState<ProductAction | null>(null);
  const [confirmingSold, setConfirmingSold] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  if (status !== "ACTIVE" && status !== "PAUSED") {
    return null;
  }

  const reactivateBlocked =
    status === "PAUSED" &&
    (moderationStatus === "UNDER_REVIEW" ||
      moderationStatus === "REJECTED" ||
      shopSuspended);

  async function run(action: ProductAction) {
    setBusy(action);
    setError(null);
    setSessionExpired(false);
    const result = await espaceRequest<unknown>(
      `products/${productId}/${action}`,
      { method: "PATCH" },
    );
    setBusy(null);
    setConfirmingSold(false);
    if (!result.ok) {
      if (result.status === 401) {
        setSessionExpired(true);
      } else {
        setError(result.message);
      }
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {status === "ACTIVE" && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => run("pause")}
          >
            {busy === "pause" ? "Mise en pause…" : "Mettre en pause"}
          </Button>
        )}
        {status === "PAUSED" && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null || reactivateBlocked}
            title={
              reactivateBlocked
                ? moderationStatus === "UNDER_REVIEW" ||
                  moderationStatus === "REJECTED"
                  ? "Annonce en cours de vérification ou rejetée : réactivation impossible."
                  : "Boutique suspendue : réactivation impossible."
                : undefined
            }
            onClick={() => run("reactivate")}
          >
            {busy === "reactivate" ? "Réactivation…" : "Réactiver"}
          </Button>
        )}
        {confirmingSold ? (
          <span className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5">
            <span className="text-caption text-neutral-800">
              Confirmer la vente ?
            </span>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={busy !== null}
              onClick={() => run("mark-sold")}
            >
              {busy === "mark-sold" ? "Traitement…" : "Oui, vendue"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy !== null}
              onClick={() => setConfirmingSold(false)}
            >
              Non
            </Button>
          </span>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => setConfirmingSold(true)}
          >
            Marquer comme vendue
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-caption text-red-800">
          {error}
        </p>
      )}
      {sessionExpired && (
        <p role="alert" className="text-caption text-red-800">
          Votre session a expiré.{" "}
          <Link
            href={`/connexion?next=${encodeURIComponent(pathname)}`}
            className="font-medium underline"
          >
            Reconnectez-vous
          </Link>
          .
        </p>
      )}
    </div>
  );
}
