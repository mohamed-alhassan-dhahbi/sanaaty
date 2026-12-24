"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import type { ServiceRequestStatus } from "@/lib/types";

type RequestAction = "cancel" | "accept" | "refuse" | "close";

interface ActionOption {
  action: RequestAction;
  label: string;
  confirm: boolean;
  variant: "primary" | "outline";
}

function actionsFor(
  role: "CUSTOMER" | "ARTISAN",
  status: ServiceRequestStatus,
): ActionOption[] {
  if (role === "CUSTOMER") {
    if (status === "NEW" || status === "CONSULTED" || status === "ACCEPTED") {
      return [
        { action: "cancel", label: "Annuler la demande", confirm: true, variant: "outline" },
      ];
    }
    return [];
  }
  if (status === "NEW") {
    return [
      { action: "cancel", label: "Annuler la demande", confirm: true, variant: "outline" },
    ];
  }
  if (status === "CONSULTED") {
    return [
      { action: "accept", label: "Accepter", confirm: false, variant: "primary" },
      { action: "refuse", label: "Refuser", confirm: true, variant: "outline" },
      { action: "cancel", label: "Annuler", confirm: true, variant: "outline" },
    ];
  }
  if (status === "ACCEPTED") {
    return [
      { action: "close", label: "Clôturer", confirm: true, variant: "primary" },
      { action: "cancel", label: "Annuler", confirm: true, variant: "outline" },
    ];
  }
  return [];
}

export function ServiceRequestActions({
  requestId,
  status,
  role,
}: {
  requestId: string;
  status: ServiceRequestStatus;
  role: "CUSTOMER" | "ARTISAN";
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace/demandes";
  const [busy, setBusy] = useState<RequestAction | null>(null);
  const [confirming, setConfirming] = useState<RequestAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const options = actionsFor(role, status);

  if (options.length === 0) {
    return null;
  }

  async function run(action: RequestAction) {
    setBusy(action);
    setError(null);
    setSessionExpired(false);
    const path =
      role === "CUSTOMER"
        ? `service-requests/${requestId}/cancel`
        : `artisans/me/service-requests/${requestId}/${action}`;
    const result = await espaceRequest<unknown>(path, { method: "PATCH" });
    setBusy(null);
    setConfirming(null);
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
        {options.map((option) => {
          if (confirming === option.action) {
            return (
              <span
                key={option.action}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5"
              >
                <span className="text-caption text-neutral-800">
                  Confirmer : {option.label.toLowerCase()} ?
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant={option.variant}
                  disabled={busy !== null}
                  onClick={() => run(option.action)}
                >
                  {busy === option.action ? "Traitement…" : "Oui"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy !== null}
                  onClick={() => setConfirming(null)}
                >
                  Non
                </Button>
              </span>
            );
          }
          return (
            <Button
              key={option.action}
              type="button"
              size="sm"
              variant={option.variant}
              disabled={busy !== null}
              onClick={() => {
                if (option.confirm) {
                  setConfirming(option.action);
                } else {
                  run(option.action);
                }
              }}
            >
              {option.label}
            </Button>
          );
        })}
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
