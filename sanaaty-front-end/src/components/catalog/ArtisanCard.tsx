import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatDistanceKm } from "@/lib/labels";
import type { ArtisanPublic } from "@/lib/types";

export function ArtisanCard({ artisan }: { artisan: ArtisanPublic }) {
  const fullName = `${artisan.firstName} ${artisan.lastName}`;
  const cities = Array.from(
    new Set(artisan.serviceAreas.map((area) => area.city)),
  );
  const specialties = artisan.specialties.slice(0, 4);
  const remainingSpecialties = artisan.specialties.length - specialties.length;

  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-neutral-200 bg-brand-white p-5 transition-colors hover:border-brand-primary">
      <div className="flex flex-wrap items-center gap-2">
        {artisan.verificationStatus === "APPROVED" && (
          <Badge variant="verified">Vérifié</Badge>
        )}
        {artisan.trade && (
          <Badge variant="inStock">{artisan.trade.name}</Badge>
        )}
      </div>

      <h3 className="text-h3 text-brand-primary">
        <Link
          href={`/artisans/${artisan.id}`}
          className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          {fullName}
        </Link>
      </h3>

      {artisan.description && (
        <p className="text-secondary-body text-neutral-700 line-clamp-3">
          {artisan.description}
        </p>
      )}

      {specialties.length > 0 && (
        <p className="text-secondary-body text-neutral-700">
          Spécialités :{" "}
          {specialties.map((specialty) => specialty.name).join(", ")}
          {remainingSpecialties > 0 ? ` (+${remainingSpecialties})` : ""}
        </p>
      )}

      <div className="mt-auto space-y-1 text-secondary-body text-neutral-700">
        {typeof artisan.experience === "number" && (
          <p>{artisan.experience} an(s) d’expérience</p>
        )}
        {cities.length > 0 && <p>Zones : {cities.join(", ")}</p>}
        {artisan.distanceKm !== null && (
          <p>À {formatDistanceKm(artisan.distanceKm)}</p>
        )}
      </div>

      <Link
        href={`/artisans/${artisan.id}`}
        className="text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        Voir la fiche →
      </Link>
    </article>
  );
}
