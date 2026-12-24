import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, ErrorNotice } from "@/components/catalog/CatalogStates";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import type { Specialty, Trade } from "@/lib/types";

export const metadata: Metadata = {
  title: "Services — Sana3ty",
  description:
    "Catalogue des métiers et spécialités : trouvez un artisan qualifié pour votre besoin.",
};

interface TradeWithSpecialties {
  trade: Trade;
  specialties: Specialty[];
}

type ServicesOutcome =
  | { ok: true; data: TradeWithSpecialties[] }
  | { ok: false; message: string };

export default async function ServicesPage() {
  const outcome: ServicesOutcome = await apiGet<Trade[]>("/api/trades")
    .then(async (trades): Promise<ServicesOutcome> => {
      const withSpecialties = await Promise.all(
        trades.map(async (trade): Promise<TradeWithSpecialties> => {
          const specialties = await apiGet<Specialty[]>(
            `/api/trades/${trade.id}/specialties`,
          ).catch((): Specialty[] => []);
          return { trade, specialties };
        }),
      );
      return { ok: true, data: withSpecialties };
    })
    .catch(
      (error: unknown): ServicesOutcome => ({
        ok: false,
        message:
          error instanceof ApiError
            ? error.message
            : "Impossible de charger le catalogue des services.",
      }),
    );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-h1 text-brand-primary">Services</h1>
        <p className="text-body text-neutral-700">
          Choisissez un métier ou une spécialité pour trouver les artisans
          correspondants.
        </p>
      </header>

      {!outcome.ok && <ErrorNotice message={outcome.message} />}

      {outcome.ok && outcome.data.length === 0 && (
        <EmptyState
          title="Aucun métier n’est disponible pour le moment."
          description="Le catalogue des services sera enrichi prochainement."
        />
      )}

      {outcome.ok && outcome.data.length > 0 && (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {outcome.data.map(({ trade, specialties }) => (
            <li
              key={trade.id}
              className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-brand-white p-5"
            >
              <h2 className="text-h3 text-brand-primary">{trade.name}</h2>
              {trade.description && (
                <p className="text-secondary-body text-neutral-700">
                  {trade.description}
                </p>
              )}

              {specialties.length > 0 && (
                <div className="space-y-2">
                  <p className="text-secondary-body font-medium text-brand-black">
                    Spécialités
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {specialties.map((specialty) => (
                      <li key={specialty.id}>
                        <Link
                          href={`/artisans?tradeId=${trade.id}&specialtyId=${specialty.id}`}
                          className="inline-flex rounded-full border border-brand-primary/30 bg-brand-primary/5 px-3 py-1 text-caption font-medium text-brand-primary hover:bg-brand-primary hover:text-brand-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                        >
                          {specialty.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Link
                href={`/artisans?tradeId=${trade.id}`}
                className={`${SECONDARY_LINK_CLASSES} mt-auto self-start`}
              >
                Voir les artisans →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
