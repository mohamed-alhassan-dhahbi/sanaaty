"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";

export function AdminModerationForm({
  resource,
  id,
  action,
}: {
  resource: "products" | "shops";
  id: string;
  action: "hide" | "restore";
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace";
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const noteId = `${resource}-moderation-note-${id}-${action}`;
  const isHide = action === "hide";

  async function run() {
    setBusy(true);
    setError(null);
    setSuccess(null);
    setSessionExpired(false);
    const trimmed = note.trim();
    const result = await espaceRequest<unknown>(
      `admin/${resource}/${id}/${action}`,
      {
        method: "PATCH",
        body: trimmed.length > 0 ? { note: trimmed } : {},
      },
    );
    setBusy(false);
    setConfirming(false);
    if (!result.ok) {
      if (result.status === 401) {
        setSessionExpired(true);
      } else {
        setError(result.message);
      }
      return;
    }
    setNote("");
    setSuccess(isHide ? "Élément masqué." : "Élément restauré.");
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={noteId}
        className="block text-caption font-medium text-brand-black"
      >
        Note de modération (facultatif)
      </label>
      <input
        id={noteId}
        className={FIELD_CONTROL_CLASSES}
        maxLength={1000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        disabled={busy}
      />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5">
          <span className="text-caption text-neutral-800">
            {isHide
              ? "Confirmer le masquage de cet élément ?"
              : "Confirmer la restauration de cet élément ?"}
          </span>
          <Button
            type="button"
            size="sm"
            variant={isHide ? "primary" : "outline"}
            disabled={busy}
            onClick={run}
          >
            {busy ? "Traitement…" : "Oui, confirmer"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setConfirming(false)}
          >
            Annuler
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant={isHide ? "outline" : "primary"}
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          {isHide ? "Masquer" : "Restaurer"}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-caption text-red-800">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-caption text-brand-primary">
          {success}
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
