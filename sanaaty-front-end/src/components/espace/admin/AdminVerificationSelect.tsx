"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";

interface VerificationOption {
  value: string;
  label: string;
}

export function AdminVerificationSelect({
  resource,
  id,
  initialValue,
  options,
  label,
}: {
  resource: "artisans" | "shops";
  id: string;
  initialValue: string;
  options: VerificationOption[];
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/espace";
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    setSuccess(null);
    setSessionExpired(false);
    const result = await espaceRequest<unknown>(
      `admin/${resource}/${id}/verification-status`,
      {
        method: "PATCH",
        body: { verificationStatus: value },
      },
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
    setSuccess("Statut de vérification mis à jour.");
    router.refresh();
  }

  const optionId = `${resource}-verification-${id}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={optionId}
        className="block text-caption font-medium text-brand-black"
      >
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <select
          id={optionId}
          className={`${FIELD_CONTROL_CLASSES} w-auto min-w-40`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={busy}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || value === initialValue}
          onClick={handleSubmit}
        >
          {busy ? "Mise à jour…" : "Mettre à jour"}
        </Button>
      </div>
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
