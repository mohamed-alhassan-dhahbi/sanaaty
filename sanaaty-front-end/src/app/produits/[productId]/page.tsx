import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorNotice } from "@/components/catalog/CatalogStates";
import { ProductImage } from "@/components/catalog/ProductImage";
import { ContactSection } from "@/components/contact/ContactSection";
import { FavoriteButton } from "@/components/espace/FavoriteButton";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadFavoriteId } from "@/lib/espace";
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  SELLER_TYPE_LABELS,
  formatDate,
  formatDistanceKm,
  formatPrice,
} from "@/lib/labels";
import { UUID_PATTERN } from "@/lib/search-params";
import { readSession } from "@/lib/session";
import type { ProductDetail } from "@/lib/types";

export const metadata: Metadata = {
  title: "Fiche produit — Sana3ty",
};

interface ProductPageProps {
  params: Promise<{ productId: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { productId } = await params;
  if (!UUID_PATTERN.test(productId)) {
    notFound();
  }

  let product: ProductDetail;
  try {
    product = await apiGet<ProductDetail>(`/api/products/${productId}`);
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
              : "Impossible de charger cette annonce."
          }
        />
        <Link
          href="/marketplace"
          className="mt-6 inline-block text-sm font-medium text-brand-primary hover:underline"
        >
          ← Retour au Marketplace
        </Link>
      </div>
    );
  }

  const sold = product.publicationStatus === "SOLD";
  const mainImage = product.images[0];
  const session = await readSession();
  const canFavorite =
    session?.user.role === "CUSTOMER" || session?.user.role === "ARTISAN";
  const favoriteId =
    session && canFavorite
      ? await loadFavoriteId(session.token, "PRODUCT", product.id)
      : null;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/marketplace"
        className="inline-block text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        ← Retour au Marketplace
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-neutral-200">
            <ProductImage
              path={mainImage?.url}
              alt={product.name}
              className="aspect-[4/3] w-full"
              eager
            />
          </div>
          {product.images.length > 1 && (
            <ul className="grid grid-cols-4 gap-2" aria-label="Autres photos">
              {product.images.slice(1).map((image) => (
                <li
                  key={image.id}
                  className="overflow-hidden rounded-lg border border-neutral-200"
                >
                  <ProductImage
                    path={image.url}
                    alt={`${product.name} — photo ${image.sortOrder + 1}`}
                    className="aspect-square w-full"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {product.sponsored && <Badge variant="sponsored">Sponsorisé</Badge>}
            {sold ? (
              <Badge variant="sold">Vendu</Badge>
            ) : (
              <Badge
                variant={
                  product.availabilityStatus === "IN_STOCK"
                    ? "inStock"
                    : product.availabilityStatus === "LOW_STOCK"
                      ? "lowStock"
                      : product.availabilityStatus === "ON_ORDER"
                        ? "onOrder"
                        : "outOfStock"
                }
              >
                {AVAILABILITY_LABELS[product.availabilityStatus]}
              </Badge>
            )}
            <Badge
              variant={
                product.condition === "NEUF" ? "conditionNew" : "conditionUsed"
              }
            >
              {CONDITION_LABELS[product.condition]}
            </Badge>
          </div>

          <h1 className="text-h1 text-brand-primary">{product.name}</h1>

          {product.brand && (
            <p className="text-secondary-body text-neutral-700">
              Marque : {product.brand}
            </p>
          )}

          <p className="text-h2 text-brand-primary">
            {formatPrice(product.price)}
          </p>

          {sold && (
            <p className="rounded-lg border border-neutral-300 bg-neutral-100 p-3 text-secondary-body text-neutral-800">
              Cette annonce est vendue : elle reste consultable mais n’est plus
              disponible à l’achat.
            </p>
          )}

          {product.description && (
            <p className="whitespace-pre-line text-body text-neutral-800">
              {product.description}
            </p>
          )}

          <FavoriteButton
            targetType="PRODUCT"
            targetId={product.id}
            initialFavoriteId={favoriteId}
            canFavorite={canFavorite}
            anonymous={!session}
          />

          <dl className="grid grid-cols-1 gap-2 rounded-xl border border-neutral-200 p-4 text-secondary-body text-neutral-700 sm:grid-cols-2">
            <div>
              <dt className="font-medium text-brand-black">Catégorie</dt>
              <dd>
                <Link
                  href={`/marketplace?categoryId=${product.categoryId}`}
                  className="text-brand-primary hover:underline"
                >
                  {product.categoryName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="font-medium text-brand-black">Publié le</dt>
              <dd>{formatDate(product.createdAt)}</dd>
            </div>
            {product.distanceKm !== null && (
              <div>
                <dt className="font-medium text-brand-black">Distance</dt>
                <dd>{formatDistanceKm(product.distanceKm)}</dd>
              </div>
            )}
          </dl>

          <div className="space-y-2 rounded-xl border border-neutral-200 p-4">
            <h2 className="text-h3 text-brand-black">Vendeur</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="inStock">
                {SELLER_TYPE_LABELS[product.seller.sellerType]}
              </Badge>
              {product.seller.verified && (
                <Badge variant="verified">Vérifié</Badge>
              )}
            </div>
            <p className="text-body font-medium text-brand-primary">
              <Link
                href={`/boutiques/${product.seller.id}`}
                className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                {product.seller.tradeName}
              </Link>
            </p>
            {product.seller.city && (
              <p className="text-secondary-body text-neutral-700">
                Ville : {product.seller.city}
              </p>
            )}
            {product.seller.publicAddress && (
              <p className="text-secondary-body text-neutral-700">
                Adresse publique : {product.seller.publicAddress}
              </p>
            )}
            {product.seller.description && (
              <p className="text-secondary-body text-neutral-700">
                {product.seller.description}
              </p>
            )}
            <Link
              href={`/boutiques/${product.seller.id}`}
              className="inline-block text-sm font-medium text-brand-primary hover:underline"
            >
              Voir la boutique →
            </Link>
          </div>

          <ContactSection
            contactPath={`/api/products/${product.id}/contact`}
            nextPath={`/produits/${product.id}`}
            ctaLabel="Contacter le vendeur"
            caption="La connexion est requise pour accéder aux coordonnées privées du vendeur. Aucun paiement en ligne n’est proposé en V1."
          />
        </div>
      </div>
    </div>
  );
}
