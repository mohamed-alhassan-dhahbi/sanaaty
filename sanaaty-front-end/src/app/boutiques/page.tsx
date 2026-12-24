import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, ErrorNotice } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES, FilterField } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { ShopCard } from "@/components/catalog/ShopCard";
import { Button } from "@/components/ui/Button";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import {
  readPageParam,
  readParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type { PageResponse, ShopPublic } from "@/lib/types";

export const metadata: Metadata = {
  title: "Boutiques — Sana3ty",
  description:
    "Découvrez les boutiques et artisans vendeurs locaux référencés sur Sana3ty.",
};

const PAGE_SIZE = 12;

type ShopsOutcome =
  | { ok: true; data: PageResponse<ShopPublic> }
  | { ok: false; message: string };

interface BoutiquesPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function BoutiquesPage({
  searchParams,
}: BoutiquesPageProps) {
  const raw = await searchParams;

  const keyword = readParam(raw, "keyword");
  const city = readParam(raw, "city");
  const page = readPageParam(raw);

  const filters: FilterValues = { keyword, city };
  const hasActiveFilters = Boolean(keyword || city);

  const outcome: ShopsOutcome = await apiGet<PageResponse<ShopPublic>>(
    "/api/shops",
    { ...filters, page, size: PAGE_SIZE },
  )
    .then((data): ShopsOutcome => ({ ok: true, data }))
    .catch(
      (error: unknown): ShopsOutcome => ({
        ok: false,
        message:
          error instanceof ApiError
            ? error.message
            : "Impossible de charger les boutiques.",
      }),
    );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-h1 text-brand-primary">Boutiques</h1>
        <p className="text-body text-neutral-700">
          Découvrez les pages publiques des boutiques et artisans vendeurs.
          Aucun paiement en ligne n’est proposé en V1.
        </p>
      </header>

      <form
        method="get"
        action="/boutiques"
        aria-label="Filtrer les boutiques"
        className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FilterField id="keyword" label="Recherche">
            <input
              id="keyword"
              name="keyword"
              type="search"
              defaultValue={keyword ?? ""}
              placeholder="Nom de la boutique, activité…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="city" label="Ville">
            <input
              id="city"
              name="city"
              type="text"
              defaultValue={city ?? ""}
              placeholder="Ex. Tunis, Sfax…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary">
            Filtrer
          </Button>
          <Link href="/boutiques" className={SECONDARY_LINK_CLASSES}>
            Réinitialiser
          </Link>
        </div>
      </form>

      <section aria-labelledby="boutiques-results-title" className="space-y-5">
        <h2 id="boutiques-results-title" className="text-h2 text-brand-primary">
          Boutiques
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
            title="Aucune boutique ne correspond à votre recherche."
            description="Essayez un autre nom ou une autre ville."
          >
            {hasActiveFilters && (
              <Link href="/boutiques" className={SECONDARY_LINK_CLASSES}>
                Réinitialiser les filtres
              </Link>
            )}
          </EmptyState>
        )}

        {outcome.ok && outcome.data.content.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {outcome.data.content.map((shop) => (
                <ShopCard key={shop.id} shop={shop} />
              ))}
            </div>
            <Pagination
              page={outcome.data.page}
              totalPages={outcome.data.totalPages}
              basePath="/boutiques"
              params={filters}
            />
          </>
        )}
      </section>
    </div>
  );
}
