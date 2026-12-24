"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  FilterField,
  FIELD_CONTROL_CLASSES,
} from "@/components/catalog/FilterField";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";
import {
  ARTISAN_VERIFICATION_LABELS,
  DAY_LABELS,
  DAYS_OF_WEEK,
} from "@/lib/labels";
import type {
  ArtisanProfile,
  DayOfWeek,
  Specialty,
  Trade,
} from "@/lib/types";
import { NoticeBox, type Notice } from "./NoticeBox";

interface ServiceRow {
  name: string;
  description: string;
}

interface AreaRow {
  city: string;
  area: string;
}

interface DaySchedule {
  enabled: boolean;
  opensAt: string;
  closesAt: string;
}

function initialSchedules(profile: ArtisanProfile): Record<DayOfWeek, DaySchedule> {
  const schedules = {} as Record<DayOfWeek, DaySchedule>;
  for (const day of DAYS_OF_WEEK) {
    const existing = profile.openingHours.find(
      (opening) => opening.dayOfWeek === day,
    );
    schedules[day] = existing
      ? {
          enabled: true,
          opensAt: existing.opensAt.slice(0, 5),
          closesAt: existing.closesAt.slice(0, 5),
        }
      : { enabled: false, opensAt: "08:00", closesAt: "17:00" };
  }
  return schedules;
}

export function ArtisanProfileForm({
  initialProfile,
  trades,
}: {
  initialProfile: ArtisanProfile;
  trades: Trade[];
}) {
  const router = useRouter();
  const specialtyRequestRef = useRef(0);
  const [tradeId, setTradeId] = useState(initialProfile.trade?.id ?? "");
  const [specialtyOptions, setSpecialtyOptions] = useState<Specialty[]>(
    initialProfile.specialties,
  );
  const [specialtyError, setSpecialtyError] = useState<string | null>(null);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);
  const [selectedSpecialtyIds, setSelectedSpecialtyIds] = useState<string[]>(
    initialProfile.specialties.map((specialty) => specialty.id),
  );
  const [services, setServices] = useState<ServiceRow[]>(
    initialProfile.services.map((service) => ({
      name: service.name,
      description: service.description ?? "",
    })),
  );
  const [serviceAreas, setServiceAreas] = useState<AreaRow[]>(
    initialProfile.serviceAreas.map((area) => ({
      city: area.city,
      area: area.area,
    })),
  );
  const [schedules, setSchedules] = useState<Record<DayOfWeek, DaySchedule>>(
    () => initialSchedules(initialProfile),
  );
  const [latitude, setLatitude] = useState(
    initialProfile.latitude === null ? "" : String(initialProfile.latitude),
  );
  const [longitude, setLongitude] = useState(
    initialProfile.longitude === null ? "" : String(initialProfile.longitude),
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleTradeChange(nextTradeId: string) {
    setTradeId(nextTradeId);
    setSelectedSpecialtyIds([]);
    setSpecialtyError(null);
    const requestId = specialtyRequestRef.current + 1;
    specialtyRequestRef.current = requestId;
    if (!nextTradeId) {
      setSpecialtyOptions([]);
      setSpecialtiesLoading(false);
      return;
    }
    setSpecialtyOptions([]);
    setSpecialtiesLoading(true);
    const result = await espaceRequest<Specialty[]>(
      `trades/${nextTradeId}/specialties`,
      { method: "GET" },
    );
    if (specialtyRequestRef.current !== requestId) {
      return;
    }
    setSpecialtiesLoading(false);
    if (result.ok) {
      setSpecialtyOptions(result.data);
    } else {
      setSpecialtyOptions([]);
      setSpecialtyError(result.message);
    }
  }

  const tradeInList = initialProfile.trade
    ? trades.some((trade) => trade.id === initialProfile.trade?.id)
    : true;

  function updateService(index: number, patch: Partial<ServiceRow>) {
    setServices((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function updateArea(index: number, patch: Partial<AreaRow>) {
    setServiceAreas((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function updateSchedule(day: DayOfWeek, patch: Partial<DaySchedule>) {
    setSchedules((current) => ({
      ...current,
      [day]: { ...current[day], ...patch },
    }));
  }

  function toggleSpecialty(id: string) {
    setSelectedSpecialtyIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);

    if (!tradeId) {
      setNotice({ kind: "error", message: "Sélectionnez votre métier." });
      return;
    }

    const cleanedServices: { name: string; description: string | null }[] = [];
    const serviceNames = new Set<string>();
    for (const row of services) {
      const name = row.name.trim();
      const description = row.description.trim();
      if (name.length === 0 && description.length === 0) {
        continue;
      }
      if (name.length === 0) {
        setNotice({
          kind: "error",
          message: "Chaque service renseigné doit avoir un nom.",
        });
        return;
      }
      if (name.length > 150) {
        setNotice({
          kind: "error",
          message: "Un nom de service ne doit pas dépasser 150 caractères.",
        });
        return;
      }
      if (description.length > 2000) {
        setNotice({
          kind: "error",
          message:
            "La description d’un service ne doit pas dépasser 2000 caractères.",
        });
        return;
      }
      const key = name.toLowerCase();
      if (serviceNames.has(key)) {
        setNotice({
          kind: "error",
          message: "Un même service ne peut apparaître qu’une seule fois.",
        });
        return;
      }
      serviceNames.add(key);
      cleanedServices.push({
        name,
        description: description.length > 0 ? description : null,
      });
    }

    const cleanedAreas: { city: string; area: string }[] = [];
    const areaKeys = new Set<string>();
    for (const row of serviceAreas) {
      const city = row.city.trim();
      const area = row.area.trim();
      if (city.length === 0 && area.length === 0) {
        continue;
      }
      if (city.length === 0 || area.length === 0) {
        setNotice({
          kind: "error",
          message: "Renseignez la ville et la zone d’intervention ensemble.",
        });
        return;
      }
      if (city.length > 100 || area.length > 150) {
        setNotice({
          kind: "error",
          message:
            "La ville (100 caractères max.) ou la zone (150 caractères max.) est trop longue.",
        });
        return;
      }
      const key = `${city.toLowerCase()}|${area.toLowerCase()}`;
      if (areaKeys.has(key)) {
        setNotice({
          kind: "error",
          message: "Une même zone d’intervention ne peut apparaître qu’une seule fois.",
        });
        return;
      }
      areaKeys.add(key);
      cleanedAreas.push({ city, area });
    }

    const openingHours: {
      dayOfWeek: DayOfWeek;
      opensAt: string;
      closesAt: string;
    }[] = [];
    for (const day of DAYS_OF_WEEK) {
      const schedule = schedules[day];
      if (!schedule.enabled) {
        continue;
      }
      if (!schedule.opensAt || !schedule.closesAt) {
        setNotice({
          kind: "error",
          message: `Renseignez les horaires d’ouverture du ${DAY_LABELS[day].toLowerCase()}.`,
        });
        return;
      }
      if (schedule.opensAt >= schedule.closesAt) {
        setNotice({
          kind: "error",
          message: "L’heure d’ouverture doit précéder l’heure de fermeture.",
        });
        return;
      }
      openingHours.push({
        dayOfWeek: day,
        opensAt: schedule.opensAt,
        closesAt: schedule.closesAt,
      });
    }

    const trimmedLat = latitude.trim();
    const trimmedLng = longitude.trim();
    if ((trimmedLat.length > 0) !== (trimmedLng.length > 0)) {
      setNotice({
        kind: "error",
        message: "Renseignez la latitude et la longitude ensemble.",
      });
      return;
    }
    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    if (trimmedLat.length > 0 && trimmedLng.length > 0) {
      parsedLat = Number(trimmedLat);
      parsedLng = Number(trimmedLng);
      if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        setNotice({
          kind: "error",
          message: "La latitude doit être comprise entre -90 et 90.",
        });
        return;
      }
      if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        setNotice({
          kind: "error",
          message: "La longitude doit être comprise entre -180 et 180.",
        });
        return;
      }
    }

    setBusy(true);
    const result = await espaceRequest<ArtisanProfile>("artisans/me/profile", {
      method: "PUT",
      body: {
        tradeId,
        specialtyIds: selectedSpecialtyIds,
        services: cleanedServices,
        serviceAreas: cleanedAreas,
        openingHours,
        latitude: parsedLat,
        longitude: parsedLng,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: "error", message: result.message });
      return;
    }
    setServices(
      cleanedServices.map((service) => ({
        name: service.name,
        description: service.description ?? "",
      })),
    );
    setServiceAreas(cleanedAreas);
    setNotice({ kind: "success", message: "Profil artisan mis à jour." });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant={
            initialProfile.verificationStatus === "APPROVED"
              ? "verified"
              : "neutral"
          }
        >
          {ARTISAN_VERIFICATION_LABELS[initialProfile.verificationStatus]}
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FilterField id="artisan-trade" label="Métier">
            <select
              id="artisan-trade"
              className={FIELD_CONTROL_CLASSES}
              value={tradeId}
              onChange={(event) => handleTradeChange(event.target.value)}
            >
              <option value="">Sélectionnez un métier</option>
              {!tradeInList && initialProfile.trade && (
                <option value={initialProfile.trade.id} disabled>
                  {initialProfile.trade.name} (indisponible)
                </option>
              )}
              {trades.map((trade) => (
                <option key={trade.id} value={trade.id}>
                  {trade.name}
                </option>
              ))}
            </select>
          </FilterField>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-secondary-body font-medium text-brand-black">
            Spécialités
          </legend>
          {specialtiesLoading ? (
            <p className="text-caption text-neutral-600">
              Chargement des spécialités…
            </p>
          ) : specialtyError ? (
            <NoticeBox notice={{ kind: "error", message: specialtyError }} />
          ) : specialtyOptions.length === 0 ? (
            <p className="text-caption text-neutral-600">
              {tradeId
                ? "Aucune spécialité disponible pour ce métier."
                : "Sélectionnez un métier pour voir les spécialités."}
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {specialtyOptions
                .filter((specialty) => specialty.active)
                .map((specialty) => (
                  <label
                    key={specialty.id}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 text-body text-brand-black"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-brand-primary"
                      checked={selectedSpecialtyIds.includes(specialty.id)}
                      onChange={() => toggleSpecialty(specialty.id)}
                    />
                    {specialty.name}
                  </label>
                ))}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-secondary-body font-medium text-brand-black">
            Services proposés
          </legend>
          {services.length === 0 && (
            <p className="text-caption text-neutral-600">
              Ajoutez les prestations que vous proposez.
            </p>
          )}
          {services.map((service, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-xl border border-neutral-200 p-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"
            >
              <FilterField
                id={`artisan-service-name-${index}`}
                label="Nom du service"
              >
                <input
                  id={`artisan-service-name-${index}`}
                  className={FIELD_CONTROL_CLASSES}
                  maxLength={150}
                  value={service.name}
                  onChange={(event) =>
                    updateService(index, { name: event.target.value })
                  }
                />
              </FilterField>
              <FilterField
                id={`artisan-service-desc-${index}`}
                label="Description (facultative)"
              >
                <input
                  id={`artisan-service-desc-${index}`}
                  className={FIELD_CONTROL_CLASSES}
                  maxLength={2000}
                  value={service.description}
                  onChange={(event) =>
                    updateService(index, { description: event.target.value })
                  }
                />
              </FilterField>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() =>
                  setServices((rows) => rows.filter((_, i) => i !== index))
                }
              >
                Retirer
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() =>
              setServices((rows) => [...rows, { name: "", description: "" }])
            }
          >
            + Ajouter un service
          </Button>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-secondary-body font-medium text-brand-black">
            Zones d’intervention
          </legend>
          {serviceAreas.length === 0 && (
            <p className="text-caption text-neutral-600">
              Indiquez les villes et zones où vous intervenez.
            </p>
          )}
          {serviceAreas.map((area, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-xl border border-neutral-200 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            >
              <FilterField id={`artisan-area-city-${index}`} label="Ville">
                <input
                  id={`artisan-area-city-${index}`}
                  className={FIELD_CONTROL_CLASSES}
                  maxLength={100}
                  value={area.city}
                  onChange={(event) =>
                    updateArea(index, { city: event.target.value })
                  }
                />
              </FilterField>
              <FilterField id={`artisan-area-zone-${index}`} label="Zone">
                <input
                  id={`artisan-area-zone-${index}`}
                  className={FIELD_CONTROL_CLASSES}
                  maxLength={150}
                  value={area.area}
                  onChange={(event) =>
                    updateArea(index, { area: event.target.value })
                  }
                />
              </FilterField>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() =>
                  setServiceAreas((rows) => rows.filter((_, i) => i !== index))
                }
              >
                Retirer
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() =>
              setServiceAreas((rows) => [...rows, { city: "", area: "" }])
            }
          >
            + Ajouter une zone
          </Button>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-secondary-body font-medium text-brand-black">
            Horaires d’ouverture
          </legend>
          <div className="space-y-2">
            {DAYS_OF_WEEK.map((day) => {
              const schedule = schedules[day];
              return (
                <div
                  key={day}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 p-3"
                >
                  <label className="flex min-h-11 w-36 cursor-pointer items-center gap-2 text-body font-medium text-brand-black">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-brand-primary"
                      checked={schedule.enabled}
                      onChange={(event) =>
                        updateSchedule(day, { enabled: event.target.checked })
                      }
                    />
                    {DAY_LABELS[day]}
                  </label>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`artisan-open-${day}`}
                      className="text-caption text-neutral-700"
                    >
                      Ouvre
                    </label>
                    <input
                      id={`artisan-open-${day}`}
                      type="time"
                      className={`${FIELD_CONTROL_CLASSES} w-32`}
                      disabled={!schedule.enabled}
                      value={schedule.opensAt}
                      onChange={(event) =>
                        updateSchedule(day, { opensAt: event.target.value })
                      }
                    />
                    <label
                      htmlFor={`artisan-close-${day}`}
                      className="text-caption text-neutral-700"
                    >
                      Ferme
                    </label>
                    <input
                      id={`artisan-close-${day}`}
                      type="time"
                      className={`${FIELD_CONTROL_CLASSES} w-32`}
                      disabled={!schedule.enabled}
                      value={schedule.closesAt}
                      onChange={(event) =>
                        updateSchedule(day, { closesAt: event.target.value })
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-secondary-body font-medium text-brand-black">
            Localisation (facultative)
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <FilterField id="artisan-latitude" label="Latitude">
              <input
                id="artisan-latitude"
                type="number"
                step="any"
                min={-90}
                max={90}
                className={FIELD_CONTROL_CLASSES}
                value={latitude}
                onChange={(event) => setLatitude(event.target.value)}
              />
            </FilterField>
            <FilterField id="artisan-longitude" label="Longitude">
              <input
                id="artisan-longitude"
                type="number"
                step="any"
                min={-180}
                max={180}
                className={FIELD_CONTROL_CLASSES}
                value={longitude}
                onChange={(event) => setLongitude(event.target.value)}
              />
            </FilterField>
          </div>
        </fieldset>

        {notice && <NoticeBox notice={notice} />}

        <Button type="submit" disabled={busy}>
          {busy ? "Enregistrement…" : "Enregistrer le profil artisan"}
        </Button>
      </form>
    </div>
  );
}
