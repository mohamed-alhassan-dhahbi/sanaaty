"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";

interface AdminActionButtonProps {
  endpoint: string;
  method?: "PATCH" | "POST" | "DELETE";
  body?: unknown;
  label: string;
  confirmLabel?: string;
  busyLabel?: string;
  successMessage?: string;
  variant?: "primary" | "outline" | "accent" | "ghost";
  size?: "sm" | "md";
  disabled?: boolean;
}

export function AdminActionButton({
  endpoint,
  method = "PATCH",
  body,
  label,
  confirmLabel,
  busyLabel = "Traitement…",
  successMessage,
  variant = "outline",
  size = "sm",
  disabled = false,
}: AdminActionButtonProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace";
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  async function run() {
    setBusy(true);
    setError(null);
    setSuccess(null);
    setSessionExpired(false);
    const result = await espaceRequest<unknown>(endpoint, { method, body });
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
    if (successMessage) {
      setSuccess(successMessage);
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5">
          <span className="text-caption text-neutral-800">
            {confirmLabel} ?
          </span>
          <Button
            type="button"
            size="sm"
            variant={variant === "outline" ? "primary" : variant}
            disabled={busy}
            onClick={run}
          >
            {busy ? busyLabel : "Oui, confirmer"}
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
          size={size}
          variant={variant}
          disabled={disabled || busy}
          onClick={() => {
            if (confirmLabel) {
              setConfirming(true);
            } else {
              run();
            }
          }}
        >
          {busy ? busyLabel : label}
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
