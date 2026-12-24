import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, ErrorNotice } from "@/components/catalog/CatalogStates";
import { Pagination } from "@/components/catalog/Pagination";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ContactSection } from "@/components/contact/ContactSection";
import { FavoriteButton } from "@/components/espace/FavoriteButton";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadFavoriteId } from "@/lib/espace";
import { SELLER_TYPE_LABELS } from "@/lib/labels";
import {
  readPageParam,
  UUID_PATTERN,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import { readSession } from "@/lib/session";
import type {
  PageResponse,
  ProductSummary,
  ShopPublic,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Fiche boutique — Sana3ty",
};

const PAGE_SIZE = 12;

interface ShopPageProps {
  params: Promise<{ shopId: string }>;
  searchParams: Promise<SearchParams>;
}

export default async function ShopPage({
  params,
  searchParams,
}: ShopPageProps) {
  const { shopId } = await params;
  const raw = await searchParams;
  if (!UUID_PATTERN.test(shopId)) {
    notFound();
  }
  const page = readPageParam(raw);

  let shop: ShopPublic;
  try {
    shop = await apiGet<ShopPublic>(`/api/shops/${shopId}`);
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
              : "Impossible de charger cette boutique."
          }
        />
        <Link
          href="/boutiques"
          className="mt-6 inline-block text-sm font-medium text-brand-primary hover:underline"
        >
          ← Retour aux boutiques
        </Link>
      </div>
    );
  }

  const productsOutcome = await apiGet<PageResponse<ProductSummary>>(
    "/api/products",
    { shopId: shop.id, page, size: PAGE_SIZE },
  )
    .then((data) => ({ ok: true as const, data }))
    .catch((error: unknown) => ({
      ok: false as const,
      message:
        error instanceof ApiError
          ? error.message
          : "Impossible de charger les annonces de cette boutique.",
    }));

  const filters: FilterValues = {};
  const session = await readSession();
  const canFavorite =
    session?.user.role === "CUSTOMER" || session?.user.role === "ARTISAN";
  const favoriteId =
    session && canFavorite
      ? await loadFavoriteId(session.token, "SHOP", shop.id)
      : null;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/boutiques"
        className="inline-block text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        ← Retour aux boutiques
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="inStock">
            {SELLER_TYPE_LABELS[shop.sellerType]}
          </Badge>
          {shop.verified && <Badge variant="verified">Vérifié</Badge>}
        </div>
        <h1 className="text-h1 text-brand-primary">{shop.tradeName}</h1>
        {shop.description && (
          <p className="whitespace-pre-line text-body text-neutral-800">
            {shop.description}
          </p>
        )}
        <dl className="grid grid-cols-1 gap-2 rounded-xl border border-neutral-200 p-4 text-secondary-body text-neutral-700 sm:grid-cols-2">
          {shop.city && (
            <div>
              <dt className="font-medium text-brand-black">Ville</dt>
              <dd>{shop.city}</dd>
            </div>
          )}
          {shop.publicAddress && (
            <div>
              <dt className="font-medium text-brand-black">
                Adresse publique
              </dt>
              <dd>{shop.publicAddress}</dd>
            </div>
          )}
        </dl>
        <ContactSection
          contactPath={`/api/shops/${shop.id}/contact`}
          nextPath={`/boutiques/${shop.id}`}
          ctaLabel="Contacter cette boutique"
          caption="La connexion est requise pour accéder aux coordonnées privées. Les coordonnées bancaires ou de livraison ne sont pas collectées en V1."
        />
      </header>

      <FavoriteButton
        targetType="SHOP"
        targetId={shop.id}
        initialFavoriteId={favoriteId}
        canFavorite={canFavorite}
        anonymous={!session}
      />

      <section
        aria-labelledby="shop-products-title"
        className="space-y-5"
      >
        <h2 id="shop-products-title" className="text-h2 text-brand-primary">
          Annonces de la boutique
          {productsOutcome.ok && (
            <span className="text-secondary-body text-neutral-700">
              {" "}
              ({productsOutcome.data.totalElements})
            </span>
          )}
        </h2>

        {!productsOutcome.ok && (
          <ErrorNotice message={productsOutcome.message} />
        )}

        {productsOutcome.ok &&
          productsOutcome.data.totalElements === 0 && (
            <EmptyState
              title="Cette boutique n’a pas encore publié d’annonce."
              description="Revenez plus tard pour découvrir ses produits."
            />
          )}

        {productsOutcome.ok && productsOutcome.data.content.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {productsOutcome.data.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination
              page={productsOutcome.data.page}
              totalPages={productsOutcome.data.totalPages}
              basePath={`/boutiques/${shop.id}`}
              params={filters}
            />
          </>
        )}
      </section>
    </div>
  );
}
