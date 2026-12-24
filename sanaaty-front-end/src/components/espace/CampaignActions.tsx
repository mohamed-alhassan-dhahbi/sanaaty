"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import type { CampaignStatus } from "@/lib/types";

export function CampaignActions({
  campaignId,
  status,
}: {
  campaignId: string;
  status: CampaignStatus;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace/campagnes";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  if (status !== "DRAFT") {
    return null;
  }

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    setSessionExpired(false);
    const result = await espaceRequest<unknown>(
      `campaigns/${campaignId}/submit`,
      { method: "PATCH" },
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
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="sm"
        variant="primary"
        disabled={busy}
        onClick={handleSubmit}
      >
        {busy ? "Soumission…" : "Soumettre pour validation"}
      </Button>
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
