import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorNotice } from "@/components/catalog/CatalogStates";
import { ContactSection } from "@/components/contact/ContactSection";
import { FavoriteButton } from "@/components/espace/FavoriteButton";
import { ServiceRequestForm } from "@/components/espace/ServiceRequestForm";
import { Badge } from "@/components/ui/Badge";
import { PRIMARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { loadFavoriteId } from "@/lib/espace";
import { DAY_LABELS } from "@/lib/labels";
import { UUID_PATTERN } from "@/lib/search-params";
import { readSession } from "@/lib/session";
import type { ArtisanPublic } from "@/lib/types";

export const metadata: Metadata = {
  title: "Fiche artisan — Sana3ty",
};

function formatTime(time: string): string {
  return time.length >= 5 ? time.slice(0, 5) : time;
}

interface ArtisanPageProps {
  params: Promise<{ artisanId: string }>;
}

export default async function ArtisanPage({ params }: ArtisanPageProps) {
  const { artisanId } = await params;
  if (!UUID_PATTERN.test(artisanId)) {
    notFound();
  }

  let artisan: ArtisanPublic;
  try {
    artisan = await apiGet<ArtisanPublic>(`/api/artisans/${artisanId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <ErrorNotice
          message={
            error instanceof ApiError
              ? error.message
              : "Impossible de charger cette fiche artisan."
          }
        />
        <Link
          href="/artisans"
          className="mt-6 inline-block text-sm font-medium text-brand-primary hover:underline"
        >
          ← Retour aux artisans
        </Link>
      </div>
    );
  }

  const fullName = `${artisan.firstName} ${artisan.lastName}`;
  const serviceCities = Array.from(
    new Set(artisan.serviceAreas.map((area) => area.city)),
  );
  const session = await readSession();
  const role = session?.user.role;
  const isSelf = session?.user.id === artisan.id;
  const canFavorite = role === "CUSTOMER" || role === "ARTISAN";
  const favoriteId =
    session && canFavorite
      ? await loadFavoriteId(session.token, "ARTISAN", artisan.id)
      : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/artisans"
        className="inline-block text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        ← Retour aux artisans
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {artisan.verificationStatus === "APPROVED" && (
            <Badge variant="verified">Vérifié</Badge>
          )}
          {artisan.trade && (
            <Badge variant="inStock">{artisan.trade.name}</Badge>
          )}
        </div>
        <h1 className="text-h1 text-brand-primary">{fullName}</h1>
        {artisan.description && (
          <p className="whitespace-pre-line text-body text-neutral-800">
            {artisan.description}
          </p>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-secondary-body text-neutral-700">
          {typeof artisan.experience === "number" && (
            <span>{artisan.experience} an(s) d’expérience</span>
          )}
          {serviceCities.length > 0 && (
            <span>Zones desservies : {serviceCities.join(", ")}</span>
          )}
        </div>
      </header>

      <FavoriteButton
        targetType="ARTISAN"
        targetId={artisan.id}
        initialFavoriteId={favoriteId}
        canFavorite={canFavorite}
        anonymous={!session}
      />

      <ContactSection
        contactPath={`/api/artisans/${artisan.id}/contact`}
        nextPath={`/artisans/${artisan.id}`}
        ctaLabel="Contacter cet artisan"
        caption="La connexion est requise pour accéder aux coordonnées privées. Aucune information de contact n’est exposée publiquement."
      />

      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm sm:p-6">
        <div className="space-y-1">
          <h2 className="text-h2 text-brand-primary">Demander un service</h2>
          <p className="text-secondary-body text-neutral-700">
            Décrivez votre besoin et votre localisation : l’artisan recevra
            votre demande et pourra l’accepter ou la refuser.
          </p>
        </div>
        {!session ? (
          <Link
            href={`/connexion?next=${encodeURIComponent(`/artisans/${artisan.id}`)}`}
            className={PRIMARY_LINK_CLASSES}
          >
            Connectez-vous pour envoyer une demande
          </Link>
        ) : role === "CUSTOMER" ? (
          <ServiceRequestForm artisanId={artisan.id} artisanName={fullName} />
        ) : isSelf ? (
          <p className="text-secondary-body text-neutral-700">
            Vous consultez votre propre fiche publique.{" "}
            <Link
              href="/espace/demandes"
              className="font-medium text-brand-primary hover:underline"
            >
              Voir mes demandes reçues →
            </Link>
          </p>
        ) : (
          <p className="text-secondary-body text-neutral-700">
            Seuls les comptes client peuvent envoyer une demande de service à
            un artisan.
          </p>
        )}
      </section>

      {artisan.specialties.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-h2 text-brand-primary">Spécialités</h2>
          <ul className="flex flex-wrap gap-2">
            {artisan.specialties.map((specialty) => (
              <li key={specialty.id}>
                <Badge variant="neutral">{specialty.name}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      {artisan.services.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-h2 text-brand-primary">Services proposés</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {artisan.services.map((service) => (
              <li
                key={service.id}
                className="rounded-xl border border-neutral-200 p-4"
              >
                <p className="text-h4 text-brand-black">{service.name}</p>
                {service.description && (
                  <p className="mt-1 text-secondary-body text-neutral-700">
                    {service.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {artisan.serviceAreas.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-h2 text-brand-primary">Zones d’intervention</h2>
          <ul className="grid grid-cols-1 gap-2 text-body text-neutral-800 sm:grid-cols-2">
            {artisan.serviceAreas.map((area) => (
              <li
                key={area.id}
                className="rounded-lg border border-neutral-200 px-4 py-2"
              >
                {area.city}
                {area.area ? ` — ${area.area}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {artisan.openingHours.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-h2 text-brand-primary">Horaires</h2>
          <ul className="max-w-md divide-y divide-neutral-200 rounded-xl border border-neutral-200">
            {artisan.openingHours.map((slot) => (
              <li
                key={slot.id}
                className="flex items-center justify-between px-4 py-2 text-body text-neutral-800"
              >
                <span>{DAY_LABELS[slot.dayOfWeek] ?? slot.dayOfWeek}</span>
                <span>
                  {formatTime(slot.opensAt)} – {formatTime(slot.closesAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
