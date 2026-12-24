"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import { NoticeBox, type Notice } from "./NoticeBox";

export function DeactivateAccountButton() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleDeactivate() {
    setBusy(true);
    setNotice(null);
    const result = await espaceRequest<unknown>("users/me/deactivate", {
      method: "PATCH",
    });
    if (!result.ok) {
      setBusy(false);
      setNotice({ kind: "error", message: result.message });
      return;
    }
    try {
      await fetch("/api/session", { method: "DELETE" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="space-y-3">
      {notice && <NoticeBox notice={notice} />}
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-secondary-body text-red-900">
            Confirmez-vous la désactivation de votre compte ? Vous serez
            déconnecté(e) immédiatement.
          </p>
          <Button
            type="button"
            variant="primary"
            className="!bg-red-700 hover:!bg-red-800"
            disabled={busy}
            onClick={handleDeactivate}
          >
            {busy ? "Désactivation…" : "Oui, désactiver mon compte"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setConfirming(false)}
          >
            Annuler
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirming(true)}
        >
          Désactiver mon compte
        </Button>
      )}
    </div>
  );
}
