"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  FilterField,
  FIELD_CONTROL_CLASSES,
} from "@/components/catalog/FilterField";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import type { ServiceRequest } from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

const TEXTAREA_CLASSES = `${FIELD_CONTROL_CLASSES} py-2`;

const EMPTY_FORM = {
  title: "",
  description: "",
  locationCity: "",
  locationArea: "",
  locationDirections: "",
  preferredStartDate: "",
  preferredEndDate: "",
};

export function ServiceRequestForm({
  artisanId,
  artisanName,
}: {
  artisanId: string;
  artisanName: string;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function update(patch: Partial<typeof EMPTY_FORM>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    const title = form.title.trim();
    const description = form.description.trim();
    const locationCity = form.locationCity.trim();
    const locationArea = form.locationArea.trim();
    const locationDirections = form.locationDirections.trim();

    if (description.length === 0) {
      setNotice({
        kind: "error",
        message: "Décrivez le service dont vous avez besoin.",
      });
      return;
    }
    if (description.length > 5000 || title.length > 200) {
      setNotice({
        kind: "error",
        message:
          "La description (5000 caractères max.) ou le titre (200 caractères max.) est trop long.",
      });
      return;
    }
    if (locationCity.length === 0 || locationArea.length === 0) {
      setNotice({
        kind: "error",
        message: "Indiquez la ville et la zone d’intervention.",
      });
      return;
    }
    if (locationCity.length > 100 || locationArea.length > 150) {
      setNotice({
        kind: "error",
        message:
          "La ville (100 caractères max.) ou la zone (150 caractères max.) est trop longue.",
      });
      return;
    }
    if (locationDirections.length > 500) {
      setNotice({
        kind: "error",
        message: "Les indications d’accès ne doivent pas dépasser 500 caractères.",
      });
      return;
    }
    if (
      form.preferredStartDate &&
      form.preferredEndDate &&
      form.preferredEndDate < form.preferredStartDate
    ) {
      setNotice({
        kind: "error",
        message:
          "La date de fin souhaitée ne peut pas précéder la date de début.",
      });
      return;
    }

    setBusy(true);
    const result = await espaceRequest<ServiceRequest>("service-requests", {
      method: "POST",
      body: {
        artisanId,
        title: title.length > 0 ? title : null,
        description,
        locationCity,
        locationArea,
        locationDirections:
          locationDirections.length > 0 ? locationDirections : null,
        preferredStartDate: form.preferredStartDate || null,
        preferredEndDate: form.preferredEndDate || null,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setForm(EMPTY_FORM);
    setSubmitted(true);
    setNotice({
      kind: "success",
      message: `Votre demande a bien été envoyée à ${artisanName}. Suivez son avancement depuis vos demandes.`,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FilterField id="request-title" label="Titre (facultatif)">
          <input
            id="request-title"
            className={FIELD_CONTROL_CLASSES}
            maxLength={200}
            value={form.title}
            onChange={(event) => update({ title: event.target.value })}
          />
        </FilterField>
        <FilterField id="request-city" label="Ville">
          <input
            id="request-city"
            className={FIELD_CONTROL_CLASSES}
            maxLength={100}
            value={form.locationCity}
            onChange={(event) => update({ locationCity: event.target.value })}
            required
          />
        </FilterField>
        <FilterField id="request-area" label="Zone / quartier">
          <input
            id="request-area"
            className={FIELD_CONTROL_CLASSES}
            maxLength={150}
            value={form.locationArea}
            onChange={(event) => update({ locationArea: event.target.value })}
            required
          />
        </FilterField>
        <FilterField id="request-directions" label="Indications d’accès (facultatif)">
          <input
            id="request-directions"
            className={FIELD_CONTROL_CLASSES}
            maxLength={500}
            value={form.locationDirections}
            onChange={(event) =>
              update({ locationDirections: event.target.value })
            }
          />
        </FilterField>
        <FilterField id="request-start" label="Date de début souhaitée (facultatif)">
          <input
            id="request-start"
            type="date"
            className={FIELD_CONTROL_CLASSES}
            value={form.preferredStartDate}
            onChange={(event) =>
              update({ preferredStartDate: event.target.value })
            }
          />
        </FilterField>
        <FilterField id="request-end" label="Date de fin souhaitée (facultatif)">
          <input
            id="request-end"
            type="date"
            className={FIELD_CONTROL_CLASSES}
            value={form.preferredEndDate}
            onChange={(event) =>
              update({ preferredEndDate: event.target.value })
            }
          />
        </FilterField>
        <FilterField
          id="request-description"
          label="Description du besoin"
          className="sm:col-span-2"
        >
          <textarea
            id="request-description"
            rows={4}
            maxLength={5000}
            className={TEXTAREA_CLASSES}
            value={form.description}
            onChange={(event) => update({ description: event.target.value })}
            required
          />
        </FilterField>
      </div>

      {notice && <NoticeBox notice={notice} />}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Envoi…" : "Envoyer la demande"}
        </Button>
        {submitted && (
          <Link
            href="/espace/demandes"
            className="text-sm font-medium text-brand-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            Voir mes demandes
          </Link>
        )}
      </div>
    </form>
  );
}
