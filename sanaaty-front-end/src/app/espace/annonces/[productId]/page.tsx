import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EspaceLoadError, EspacePageHeader, EspaceSection } from "@/components/espace/EspaceUI";
import { ProductForm } from "@/components/espace/ProductForm";
import { ProductPhotosManager } from "@/components/espace/ProductPhotosManager";
import { ProductRowActions } from "@/components/espace/ProductRowActions";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { orderedCategories } from "@/lib/categories";
import { getShopOrNull, loadEspace, loginHref } from "@/lib/espace";
import {
  MODERATION_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
} from "@/lib/labels";
import { UUID_PATTERN } from "@/lib/search-params";
import type {
  OwnedProduct,
  ProductCategory,
  ShopPrivate,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Modifier mon annonce — Sana3ty",
};

interface EditProductPageProps {
  params: Promise<{ productId: string }>;
}

export default async function EspaceModifierAnnoncePage({
  params,
}: EditProductPageProps) {
  const { productId } = await params;
  if (!UUID_PATTERN.test(productId)) {
    notFound();
  }

  const context = await loadEspace(`/espace/annonces/${productId}`);
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;
  if (session.user.role === "ADMIN") {
    redirect("/espace");
  }

  let products: OwnedProduct[];
  let categories: ProductCategory[];
  let shop: ShopPrivate | null;
  try {
    [products, categories, shop] = await Promise.all([
      apiGet<OwnedProduct[]>("/api/products/me", {}, session.token),
      apiGet<ProductCategory[]>("/api/product-categories"),
      getShopOrNull(session.token),
    ]);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref(`/espace/annonces/${productId}`));
    }
    return (
      <EspaceLoadError message="Impossible de charger cette annonce pour le moment. Réessayez plus tard." />
    );
  }

  const product = products.find((item) => item.id === productId);
  if (!product) {
    notFound();
  }

  const shopSuspended = shop?.verificationStatus === "SUSPENDED";
  const options = orderedCategories(categories.filter((category) => category.active));
  const publicVisible =
    (product.publicationStatus === "ACTIVE" ||
      product.publicationStatus === "SOLD") &&
    product.moderationStatus !== "UNDER_REVIEW" &&
    product.moderationStatus !== "REJECTED" &&
    !shopSuspended;

  return (
    <div className="space-y-6">
      <Link
        href="/espace/annonces"
        className="inline-block text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        ← Retour à mes annonces
      </Link>

      <EspacePageHeader
        title={product.name}
        description="Modifiez les informations, gérez les photos et changez l’état de votre annonce."
        actions={
          publicVisible ? (
            <Link
              href={`/produits/${product.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Voir la page publique
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant={
            product.publicationStatus === "ACTIVE"
              ? "inStock"
              : product.publicationStatus === "PAUSED"
                ? "lowStock"
                : product.publicationStatus === "SOLD"
                  ? "sold"
                  : product.publicationStatus === "DELETED"
                    ? "outOfStock"
                    : "neutral"
          }
        >
          {PUBLICATION_STATUS_LABELS[product.publicationStatus]}
        </Badge>
        {product.moderationStatus !== "NORMAL" && (
          <Badge
            variant={
              product.moderationStatus === "REJECTED"
                ? "outOfStock"
                : product.moderationStatus === "REPORTED"
                  ? "lowStock"
                  : "onOrder"
            }
          >
            {MODERATION_STATUS_LABELS[product.moderationStatus]}
          </Badge>
        )}
      </div>

      <EspaceSection title="État de l’annonce">
        <ProductRowActions
          productId={product.id}
          status={product.publicationStatus}
          moderationStatus={product.moderationStatus}
          shopSuspended={shopSuspended}
        />
        {(product.publicationStatus === "SOLD" ||
          product.publicationStatus === "HIDDEN" ||
          product.publicationStatus === "DELETED") && (
          <p className="text-secondary-body text-neutral-700">
            Cette annonce n’est plus en ligne : aucune action de publication
            n’est disponible.
          </p>
        )}
      </EspaceSection>

      <EspaceSection title="Informations du produit">
        <ProductForm
          mode="edit"
          productId={product.id}
          initialProduct={product}
          categories={options}
        />
      </EspaceSection>

      <EspaceSection
        title="Photos"
        description="Ajoutez ou supprimez des photos de l’annonce."
      >
        <ProductPhotosManager
          productId={product.id}
          initialImages={product.images}
        />
      </EspaceSection>
    </div>
  );
}
