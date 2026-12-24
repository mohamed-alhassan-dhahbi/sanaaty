import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { ProductImage } from "@/components/catalog/ProductImage";
import { EspaceLoadError, EspacePageHeader } from "@/components/espace/EspaceUI";
import { FavoriteButton } from "@/components/espace/FavoriteButton";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadEspace, redirectIfUnauthorized } from "@/lib/espace";
import {
  CONDITION_LABELS,
  FAVORITE_TARGET_LABELS,
  SELLER_TYPE_LABELS,
  formatDate,
  formatPrice,
} from "@/lib/labels";
import type {
  ArtisanPublic,
  Favorite,
  ProductDetail,
  ShopPublic,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Mes favoris — Sana3ty",
};

type ResolvedFavorite =
  | { favorite: Favorite; ok: true; product: ProductDetail }
  | { favorite: Favorite; ok: true; shop: ShopPublic }
  | { favorite: Favorite; ok: true; artisan: ArtisanPublic }
  | { favorite: Favorite; ok: false };

async function resolveFavorite(
  favorite: Favorite,
): Promise<ResolvedFavorite> {
  try {
    if (favorite.targetType === "PRODUCT") {
      const product = await apiGet<ProductDetail>(
        `/api/products/${favorite.targetId}`,
      );
      return { favorite, ok: true, product };
    }
    if (favorite.targetType === "SHOP") {
      const shop = await apiGet<ShopPublic>(
        `/api/shops/${favorite.targetId}`,
      );
      return { favorite, ok: true, shop };
    }
    const artisan = await apiGet<ArtisanPublic>(
      `/api/artisans/${favorite.targetId}`,
    );
    return { favorite, ok: true, artisan };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirectIfUnauthorized(error, "/espace/favoris");
    }
    return { favorite, ok: false };
  }
}

export default async function EspaceFavorisPage() {
  const context = await loadEspace("/espace/favoris");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;
  if (session.user.role === "ADMIN") {
    redirect("/espace");
  }

  let favorites: Favorite[];
  try {
    favorites = await apiGet<Favorite[]>("/api/favorites", {}, session.token);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      redirectIfUnauthorized(error, "/espace/favoris");
    }
    return (
      <EspaceLoadError message="Impossible de charger vos favoris pour le moment. Réessayez plus tard." />
    );
  }

  const resolved = await Promise.all(
    favorites.map((favorite) => resolveFavorite(favorite)),
  );

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Mes favoris"
        description="Retrouvez les produits, boutiques et artisans que vous avez enregistrés."
      />

      {resolved.length === 0 ? (
        <EmptyState
          title="Aucun favori pour le moment"
          description="Ajoutez des produits, boutiques ou artisans à vos favoris depuis leurs fiches pour les retrouver ici."
        >
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/marketplace"
              className="inline-flex min-h-11 items-center rounded-lg bg-brand-primary px-5 text-sm font-medium text-brand-white transition-colors hover:bg-[#140f4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
            >
              Explorer le marketplace
            </Link>
            <Link
              href="/artisans"
              className="inline-flex min-h-11 items-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Trouver un artisan
            </Link>
          </div>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {resolved.map((entry) => {
            const { favorite } = entry;
            return (
              <li
                key={favorite.id}
                className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="neutral">
                    {FAVORITE_TARGET_LABELS[favorite.targetType]}
                  </Badge>
                  <span className="text-caption text-neutral-600">
                    Ajouté le {formatDate(favorite.createdAt)}
                  </span>
                </div>

                {!entry.ok && (
                  <p className="text-secondary-body text-neutral-700">
                    Cet élément n’est plus disponible publiquement (supprimé,
                    en pause ou retiré du catalogue).
                  </p>
                )}

                {entry.ok && "product" in entry && (
                  <div className="flex gap-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-neutral-200">
                      <ProductImage
                        path={entry.product.images[0]?.url}
                        alt={entry.product.name}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-h4 text-brand-primary">
                        <Link
                          href={`/produits/${entry.product.id}`}
                          className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                        >
                          {entry.product.name}
                        </Link>
                      </p>
                      <p className="text-secondary-body font-medium text-brand-black">
                        {formatPrice(entry.product.price)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant={
                            entry.product.condition === "NEUF"
                              ? "conditionNew"
                              : "conditionUsed"
                          }
                        >
                          {CONDITION_LABELS[entry.product.condition]}
                        </Badge>
                        {entry.product.publicationStatus === "SOLD" && (
                          <Badge variant="sold">Vendu</Badge>
                        )}
                        {entry.product.sponsored && (
                          <Badge variant="sponsored">Sponsorisé</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {entry.ok && "shop" in entry && (
                  <div className="space-y-1">
                    <p className="text-h4 text-brand-primary">
                      <Link
                        href={`/boutiques/${entry.shop.id}`}
                        className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                      >
                        {entry.shop.tradeName}
                      </Link>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="inStock">
                        {SELLER_TYPE_LABELS[entry.shop.sellerType]}
                      </Badge>
                      {entry.shop.verified && (
                        <Badge variant="verified">Vérifié</Badge>
                      )}
                    </div>
                    {entry.shop.city && (
                      <p className="text-secondary-body text-neutral-700">
                        Ville : {entry.shop.city}
                      </p>
                    )}
                  </div>
                )}

                {entry.ok && "artisan" in entry && (
                  <div className="space-y-1">
                    <p className="text-h4 text-brand-primary">
                      <Link
                        href={`/artisans/${entry.artisan.id}`}
                        className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                      >
                        {entry.artisan.firstName} {entry.artisan.lastName}
                      </Link>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {entry.artisan.verificationStatus === "APPROVED" && (
                        <Badge variant="verified">Vérifié</Badge>
                      )}
                      {entry.artisan.trade && (
                        <Badge variant="inStock">
                          {entry.artisan.trade.name}
                        </Badge>
                      )}
                    </div>
                    {entry.artisan.description && (
                      <p className="line-clamp-3 text-secondary-body text-neutral-700">
                        {entry.artisan.description}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-2">
                  <FavoriteButton
                    targetType={favorite.targetType}
                    targetId={favorite.targetId}
                    initialFavoriteId={favorite.id}
                    canFavorite
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
