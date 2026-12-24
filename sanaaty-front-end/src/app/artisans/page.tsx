import type { Metadata } from "next";
import Link from "next/link";
import { ArtisanCard } from "@/components/catalog/ArtisanCard";
import { EmptyState, ErrorNotice } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES, FilterField } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { Button } from "@/components/ui/Button";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import {
  readPageParam,
  readParam,
  readUuidParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  ArtisanPublic,
  PageResponse,
  Specialty,
  Trade,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Artisans — Sana3ty",
  description:
    "Trouvez un artisan qualifié en Tunisie : filtrez par métier, spécialité, mots-clés ou ville.",
};

const PAGE_SIZE = 12;

type ArtisansOutcome =
  | { ok: true; data: PageResponse<ArtisanPublic> }
  | { ok: false; message: string };

interface ArtisansPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function ArtisansPage({
  searchParams,
}: ArtisansPageProps) {
  const raw = await searchParams;

  const keyword = readParam(raw, "keyword");
  const tradeId = readUuidParam(raw, "tradeId");
  const specialtyId = readUuidParam(raw, "specialtyId");
  const city = readParam(raw, "city");
  const page = readPageParam(raw);

  const filters: FilterValues = { keyword, tradeId, specialtyId, city };

  const [trades, specialties, outcome] = await Promise.all([
    apiGet<Trade[]>("/api/trades").catch((): Trade[] => []),
    tradeId
      ? apiGet<Specialty[]>(`/api/trades/${tradeId}/specialties`).catch(
          (): Specialty[] => [],
        )
      : Promise.resolve<Specialty[]>([]),
    apiGet<PageResponse<ArtisanPublic>>("/api/artisans", {
      ...filters,
      page,
      size: PAGE_SIZE,
    })
      .then((data): ArtisansOutcome => ({ ok: true, data }))
      .catch(
        (error: unknown): ArtisansOutcome => ({
          ok: false,
          message:
            error instanceof ApiError
              ? error.message
              : "Impossible de charger les artisans.",
        }),
      ),
  ]);

  const activeTrade = trades.find((trade) => trade.id === tradeId);
  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== undefined,
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-h1 text-brand-primary">Artisans</h1>
        <p className="text-body text-neutral-700">
          Consultez librement les fiches publiques des artisans. Le statut
          « Vérifié » indique un profil contrôlé par Sana3ty.
        </p>
      </header>

      <form
        method="get"
        action="/artisans"
        aria-label="Filtrer les artisans"
        className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField id="keyword" label="Recherche">
            <input
              id="keyword"
              name="keyword"
              type="search"
              defaultValue={keyword ?? ""}
              placeholder="Compétence, mot-clé…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="tradeId" label="Métier">
            <select
              id="tradeId"
              name="tradeId"
              defaultValue={tradeId ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Tous les métiers</option>
              {trades.map((trade) => (
                <option key={trade.id} value={trade.id}>
                  {trade.name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField id="specialtyId" label="Spécialité">
            <select
              id="specialtyId"
              name="specialtyId"
              defaultValue={
                specialtyId && specialties.some((s) => s.id === specialtyId)
                  ? specialtyId
                  : ""
              }
              disabled={specialties.length === 0}
              className={`${FIELD_CONTROL_CLASSES} disabled:bg-neutral-100 disabled:text-neutral-500`}
            >
              <option value="">
                {activeTrade
                  ? `Toutes les spécialités (${activeTrade.name})`
                  : specialties.length === 0
                    ? "Choisissez d’abord un métier"
                    : "Toutes les spécialités"}
              </option>
              {specialties.map((specialty) => (
                <option key={specialty.id} value={specialty.id}>
                  {specialty.name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField id="city" label="Ville">
            <input
              id="city"
              name="city"
              type="text"
              defaultValue={city ?? ""}
              placeholder="Ex. Tunis, Sousse…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary">
            Filtrer
          </Button>
          <Link href="/artisans" className={SECONDARY_LINK_CLASSES}>
            Réinitialiser
          </Link>
        </div>
      </form>

      <section aria-labelledby="artisans-results-title" className="space-y-5">
        <h2 id="artisans-results-title" className="text-h2 text-brand-primary">
          Artisans
          {outcome.ok && (
            <span className="text-secondary-body text-neutral-700">
              {" "}
              ({outcome.data.totalElements})
            </span>
          )}
        </h2>

        {!outcome.ok && <ErrorNotice message={outcome.message} />}

        {outcome.ok && outcome.data.totalElements === 0 && (
          <EmptyState
            title="Aucun artisan ne correspond à votre recherche."
            description="Essayez un autre métier, une autre ville ou élargissez vos mots-clés."
          >
            {hasActiveFilters && (
              <Link href="/artisans" className={SECONDARY_LINK_CLASSES}>
                Réinitialiser les filtres
              </Link>
            )}
          </EmptyState>
        )}

        {outcome.ok && outcome.data.content.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {outcome.data.content.map((artisan) => (
                <ArtisanCard key={artisan.id} artisan={artisan} />
              ))}
            </div>
            <Pagination
              page={outcome.data.page}
              totalPages={outcome.data.totalPages}
              basePath="/artisans"
              params={filters}
            />
          </>
        )}
      </section>
    </div>
  );
}
