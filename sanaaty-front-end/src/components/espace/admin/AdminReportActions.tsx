"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import { REPORT_STATUS_LABELS } from "@/lib/labels";
import type { ReportStatus } from "@/lib/types";

function nextStatusesFor(status: ReportStatus): ReportStatus[] {
  if (status === "OPEN") return ["IN_REVIEW", "RESOLVED", "REJECTED"];
  if (status === "IN_REVIEW") return ["RESOLVED", "REJECTED"];
  return [];
}

export function AdminReportActions({
  reportId,
  status,
  currentNote,
}: {
  reportId: string;
  status: ReportStatus;
  currentNote: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace";
  const options = nextStatusesFor(status);
  const [target, setTarget] = useState<ReportStatus | "">(options[0] ?? "");
  const [note, setNote] = useState(currentNote ?? "");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  if (options.length === 0) {
    return null;
  }

  async function run() {
    if (!target) {
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    setSessionExpired(false);
    const trimmed = note.trim();
    const result = await espaceRequest<unknown>(
      `admin/reports/${reportId}/status`,
      {
        method: "PATCH",
        body: {
          status: target,
          adminNote: trimmed.length > 0 ? trimmed : null,
        },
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
    setSuccess("Statut du signalement mis à jour.");
    router.refresh();
  }

  const selectId = `report-status-${reportId}`;
  const noteId = `report-note-${reportId}`;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label
            htmlFor={selectId}
            className="text-caption font-medium text-brand-black"
          >
            Nouveau statut
          </label>
          <select
            id={selectId}
            className={FIELD_CONTROL_CLASSES}
            value={target}
            onChange={(event) => setTarget(event.target.value as ReportStatus)}
            disabled={busy}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {REPORT_STATUS_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor={noteId}
            className="text-caption font-medium text-brand-black"
          >
            Note admin (facultatif)
          </label>
          <textarea
            id={noteId}
            rows={2}
            maxLength={1000}
            className={`${FIELD_CONTROL_CLASSES} py-2`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={busy}
          />
        </div>
      </div>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5">
          <span className="text-caption text-neutral-800">
            Passer le signalement au statut «{" "}
            {target ? REPORT_STATUS_LABELS[target] : ""} » ?
          </span>
          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={busy || !target}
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
          variant="primary"
          disabled={busy || !target}
          onClick={() => setConfirming(true)}
        >
          Enregistrer le traitement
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
