import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { EmptyState, ErrorNotice } from "@/components/catalog/CatalogStates";
import { Pagination } from "@/components/catalog/Pagination";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Button } from "@/components/ui/Button";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { orderedCategories } from "@/lib/categories";
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  SELLER_TYPE_LABELS,
  SORT_OPTIONS,
} from "@/lib/labels";
import {
  readEnumParam,
  readNumberParam,
  readPageParam,
  readParam,
  readUuidParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  PageResponse,
  ProductAvailabilityStatus,
  ProductCatalogSort,
  ProductCategory,
  ProductCondition,
  ProductSummary,
  SellerType,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Marketplace — Sana3ty",
  description:
    "Catalogue public Sana3ty : produits neufs et d’occasion publiés par des artisans et boutiques locaux.",
};

const PAGE_SIZE = 20;

const CONDITIONS: ProductCondition[] = ["NEUF", "OCCASION"];
const AVAILABILITIES: ProductAvailabilityStatus[] = [
  "IN_STOCK",
  "LOW_STOCK",
  "ON_ORDER",
  "OUT_OF_STOCK",
];
const SELLER_TYPES: SellerType[] = ["ARTISAN", "BOUTIQUE"];
const SORTS: ProductCatalogSort[] = [
  "RELEVANCE",
  "NEWEST",
  "PRICE_ASC",
  "PRICE_DESC",
  "NAME_ASC",
];

type ProductOutcome =
  | { ok: true; data: PageResponse<ProductSummary> }
  | { ok: false; message: string };

interface MarketplacePageProps {
  searchParams: Promise<SearchParams>;
}

export default async function MarketplacePage({
  searchParams,
}: MarketplacePageProps) {
  const raw = await searchParams;

  const keyword = readParam(raw, "keyword");
  const categoryId = readUuidParam(raw, "categoryId");
  const minimumPrice = readNumberParam(raw, "minimumPrice");
  const maximumPrice = readNumberParam(raw, "maximumPrice");
  const condition = readEnumParam(raw, "condition", CONDITIONS);
  const availability = readEnumParam(raw, "availability", AVAILABILITIES);
  const sellerType = readEnumParam(raw, "sellerType", SELLER_TYPES);
  const city = readParam(raw, "city");
  const sort = readEnumParam(raw, "sort", SORTS);
  const page = readPageParam(raw);

  const priceRangeInvalid =
    minimumPrice !== undefined &&
    maximumPrice !== undefined &&
    minimumPrice > maximumPrice;

  const filters: FilterValues = {
    keyword,
    categoryId,
    minimumPrice,
    maximumPrice,
    condition,
    availability,
    sellerType,
    city,
    sort,
  };

  const [categories, outcome] = await Promise.all([
    apiGet<ProductCategory[]>("/api/product-categories").catch(
      (): ProductCategory[] => [],
    ),
    priceRangeInvalid
      ? Promise.resolve<ProductOutcome>({ ok: false, message: "" })
      : apiGet<PageResponse<ProductSummary>>("/api/products", {
          ...filters,
          page,
          size: PAGE_SIZE,
        })
          .then((data): ProductOutcome => ({ ok: true, data }))
          .catch(
            (error: unknown): ProductOutcome => ({
              ok: false,
              message:
                error instanceof ApiError
                  ? error.message
                  : "Impossible de charger les annonces.",
            }),
          ),
  ]);

  const categoryOptions = orderedCategories(categories);
  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== undefined,
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-h1 text-brand-primary">Marketplace</h1>
        <p className="text-body text-neutral-700">
          Produits neufs et d’occasion publiés par des artisans et des boutiques
          locales. Aucun paiement en ligne en V1 : contactez directement le
          vendeur.
        </p>
      </header>

      <form
        method="get"
        action="/marketplace"
        aria-label="Filtrer les annonces"
        className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FilterField id="keyword" label="Recherche">
            <input
              id="keyword"
              name="keyword"
              type="search"
              defaultValue={keyword ?? ""}
              placeholder="Nom, marque, boutique…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="categoryId" label="Catégorie">
            <select
              id="categoryId"
              name="categoryId"
              defaultValue={categoryId ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Toutes les catégories</option>
              {categoryOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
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
              placeholder="Ex. Tunis, Sfax…"
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="minimumPrice" label="Prix minimum (DT)">
            <input
              id="minimumPrice"
              name="minimumPrice"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              defaultValue={minimumPrice ?? ""}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="maximumPrice" label="Prix maximum (DT)">
            <input
              id="maximumPrice"
              name="maximumPrice"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              defaultValue={maximumPrice ?? ""}
              className={FIELD_CONTROL_CLASSES}
            />
          </FilterField>

          <FilterField id="condition" label="État">
            <select
              id="condition"
              name="condition"
              defaultValue={condition ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Neuf et occasion</option>
              {CONDITIONS.map((value) => (
                <option key={value} value={value}>
                  {CONDITION_LABELS[value]}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField id="availability" label="Disponibilité">
            <select
              id="availability"
              name="availability"
              defaultValue={availability ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Toutes les disponibilités</option>
              {AVAILABILITIES.map((value) => (
                <option key={value} value={value}>
                  {AVAILABILITY_LABELS[value]}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField id="sellerType" label="Type de vendeur">
            <select
              id="sellerType"
              name="sellerType"
              defaultValue={sellerType ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Artisans et boutiques</option>
              {SELLER_TYPES.map((value) => (
                <option key={value} value={value}>
                  {SELLER_TYPE_LABELS[value]}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField id="sort" label="Trier par">
            <select
              id="sort"
              name="sort"
              defaultValue={sort ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Par défaut</option>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FilterField>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary">
            Filtrer
          </Button>
          <Link href="/marketplace" className={SECONDARY_LINK_CLASSES}>
            Réinitialiser
          </Link>
        </div>
      </form>

      <section aria-labelledby="marketplace-results-title" className="space-y-5">
        <h2 id="marketplace-results-title" className="text-h2 text-brand-primary">
          Annonces
          {outcome.ok && (
            <span className="text-secondary-body text-neutral-700">
              {" "}
              ({outcome.data.totalElements})
            </span>
          )}
        </h2>

        {priceRangeInvalid && (
          <p
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 p-4 text-body text-red-900"
          >
            Le prix minimum ne peut pas dépasser le prix maximum.
          </p>
        )}

        {!priceRangeInvalid && !outcome.ok && (
          <ErrorNotice message={outcome.message} />
        )}

        {outcome.ok && outcome.data.totalElements === 0 && (
          <EmptyState
            title="Aucune annonce ne correspond à votre recherche."
            description="Essayez d’élargir vos critères ou de réinitialiser les filtres."
          >
            {hasActiveFilters && (
              <Link href="/marketplace" className={SECONDARY_LINK_CLASSES}>
                Réinitialiser les filtres
              </Link>
            )}
          </EmptyState>
        )}

        {outcome.ok && outcome.data.content.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {outcome.data.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination
              page={outcome.data.page}
              totalPages={outcome.data.totalPages}
              basePath="/marketplace"
              params={filters}
            />
          </>
        )}
      </section>
    </div>
  );
}
