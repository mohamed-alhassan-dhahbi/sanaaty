import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { ProductImage } from "@/components/catalog/ProductImage";
import { EspaceLoadError, EspacePageHeader } from "@/components/espace/EspaceUI";
import { ProductRowActions } from "@/components/espace/ProductRowActions";
import { NoticeBox } from "@/components/espace/NoticeBox";
import { Badge } from "@/components/ui/Badge";
import { PRIMARY_LINK_CLASSES, SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { getShopOrNull, loadEspace, loginHref } from "@/lib/espace";
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  MODERATION_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
  formatDate,
  formatPrice,
} from "@/lib/labels";
import type {
  OwnedProduct,
  ProductModerationStatus,
  ProductPublicationStatus,
  ShopPrivate,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Mes annonces — Sana3ty",
};

function publicationVariant(status: ProductPublicationStatus) {
  if (status === "ACTIVE") return "inStock" as const;
  if (status === "PAUSED") return "lowStock" as const;
  if (status === "SOLD") return "sold" as const;
  if (status === "DELETED") return "outOfStock" as const;
  return "neutral" as const;
}

function moderationVariant(status: ProductModerationStatus) {
  if (status === "REPORTED") return "lowStock" as const;
  if (status === "UNDER_REVIEW") return "onOrder" as const;
  if (status === "REJECTED") return "outOfStock" as const;
  return "neutral" as const;
}

export default async function EspaceAnnoncesPage() {
  const context = await loadEspace("/espace/annonces");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;
  if (session.user.role === "ADMIN") {
    redirect("/espace");
  }

  let products: OwnedProduct[];
  let shop: ShopPrivate | null;
  try {
    [products, shop] = await Promise.all([
      apiGet<OwnedProduct[]>("/api/products/me", {}, session.token),
      getShopOrNull(session.token),
    ]);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/annonces"));
    }
    return (
      <EspaceLoadError message="Impossible de charger vos annonces pour le moment. Réessayez plus tard." />
    );
  }

  const shopSuspended = shop?.verificationStatus === "SUSPENDED";
  const canPublish = shop !== null && !shopSuspended;

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Mes annonces"
        description="Créez, modifiez et suivez vos annonces produits."
        actions={
          canPublish ? (
            <Link href="/espace/annonces/nouvelle" className={PRIMARY_LINK_CLASSES}>
              + Nouvelle annonce
            </Link>
          ) : undefined
        }
      />

      {!shop && (
        <EmptyState
          title="Créez votre boutique pour publier des annonces"
          description="Un profil boutique est nécessaire avant de pouvoir publier un produit."
        >
          <Link href="/espace/boutique" className={PRIMARY_LINK_CLASSES}>
            Créer ma boutique
          </Link>
        </EmptyState>
      )}

      {shop && shopSuspended && (
        <NoticeBox
          notice={{
            kind: "error",
            message:
              "Votre boutique est suspendue : vos annonces ne sont pas visibles publiquement et aucune nouvelle annonce ne peut être publiée.",
          }}
        />
      )}

      {shop && products.length === 0 && (
        <EmptyState
          title="Aucune annonce pour le moment"
          description={
            canPublish
              ? "Publiez votre premier produit avec au moins une photo pour commencer à vendre."
              : "Votre boutique est suspendue : la publication est momentanément impossible."
          }
        >
          {canPublish && (
            <Link href="/espace/annonces/nouvelle" className={PRIMARY_LINK_CLASSES}>
              + Nouvelle annonce
            </Link>
          )}
        </EmptyState>
      )}

      {shop && products.length > 0 && (
        <ul className="space-y-4">
          {products.map((product) => {
            const publicVisible =
              (product.publicationStatus === "ACTIVE" ||
                product.publicationStatus === "SOLD") &&
              product.moderationStatus !== "UNDER_REVIEW" &&
              product.moderationStatus !== "REJECTED" &&
              !shopSuspended;
            return (
              <li
                key={product.id}
                className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm sm:flex-row"
              >
                <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl border border-neutral-200 sm:h-28 sm:w-40">
                  <ProductImage
                    path={product.images[0]?.url}
                    alt={product.name}
                    className="h-full w-full"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-h4 text-brand-primary">
                        {product.name}
                      </h2>
                      <p className="text-caption text-neutral-600">
                        Créée le {formatDate(product.createdAt)} ·{" "}
                        {product.images.length} photo(s)
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={publicationVariant(product.publicationStatus)}>
                        {PUBLICATION_STATUS_LABELS[product.publicationStatus]}
                      </Badge>
                      {product.moderationStatus !== "NORMAL" && (
                        <Badge variant={moderationVariant(product.moderationStatus)}>
                          {MODERATION_STATUS_LABELS[product.moderationStatus]}
                        </Badge>
                      )}
                      <Badge
                        variant={
                          product.condition === "NEUF"
                            ? "conditionNew"
                            : "conditionUsed"
                        }
                      >
                        {CONDITION_LABELS[product.condition]}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-secondary-body font-medium text-brand-black">
                    {formatPrice(product.price)} ·{" "}
                    {AVAILABILITY_LABELS[product.availabilityStatus]}
                  </p>

                  {product.description && (
                    <p className="line-clamp-2 text-secondary-body text-neutral-700">
                      {product.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/espace/annonces/${product.id}`}
                      className={SECONDARY_LINK_CLASSES}
                    >
                      Modifier / photos
                    </Link>
                    {publicVisible && (
                      <Link
                        href={`/produits/${product.id}`}
                        className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                      >
                        Voir la page publique →
                      </Link>
                    )}
                  </div>

                  <ProductRowActions
                    productId={product.id}
                    status={product.publicationStatus}
                    moderationStatus={product.moderationStatus}
                    shopSuspended={shopSuspended}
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
