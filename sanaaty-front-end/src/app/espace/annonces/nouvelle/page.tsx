import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { EspaceLoadError, EspacePageHeader, EspaceSection } from "@/components/espace/EspaceUI";
import { NoticeBox } from "@/components/espace/NoticeBox";
import { ProductForm } from "@/components/espace/ProductForm";
import { PRIMARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { orderedCategories } from "@/lib/categories";
import { getShopOrNull, loadEspace, loginHref } from "@/lib/espace";
import type { ProductCategory, ShopPrivate } from "@/lib/types";

export const metadata: Metadata = {
  title: "Nouvelle annonce — Sana3ty",
};

export default async function EspaceNouvelleAnnoncePage() {
  const context = await loadEspace("/espace/annonces/nouvelle");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;
  if (session.user.role === "ADMIN") {
    redirect("/espace");
  }

  let shop: ShopPrivate | null;
  try {
    shop = await getShopOrNull(session.token);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/annonces/nouvelle"));
    }
    return (
      <EspaceLoadError message="Impossible de vérifier votre boutique pour le moment. Réessayez plus tard." />
    );
  }

  if (!shop) {
    return (
      <div className="space-y-6">
        <EspacePageHeader title="Nouvelle annonce" />
        <EmptyState
          title="Créez votre boutique avant de publier une annonce"
          description="Un profil boutique est nécessaire pour publier des produits."
        >
          <Link href="/espace/boutique" className={PRIMARY_LINK_CLASSES}>
            Créer ma boutique
          </Link>
        </EmptyState>
      </div>
    );
  }

  if (shop.verificationStatus === "SUSPENDED") {
    return (
      <div className="space-y-6">
        <EspacePageHeader title="Nouvelle annonce" />
        <NoticeBox
          notice={{
            kind: "error",
            message:
              "Votre boutique est suspendue : la publication d’une nouvelle annonce est impossible.",
          }}
        />
        <Link href="/espace/boutique" className={PRIMARY_LINK_CLASSES}>
          Gérer ma boutique
        </Link>
      </div>
    );
  }

  let categories: ProductCategory[];
  try {
    categories = await apiGet<ProductCategory[]>("/api/product-categories");
  } catch (error) {
    return (
      <EspaceLoadError
        message={
          error instanceof ApiError
            ? error.message
            : "Impossible de charger les catégories pour le moment."
        }
      />
    );
  }

  const options = orderedCategories(categories.filter((category) => category.active));

  return (
    <div className="space-y-6">
      <Link
        href="/espace/annonces"
        className="inline-block text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        ← Retour à mes annonces
      </Link>
      <EspacePageHeader
        title="Nouvelle annonce"
        description="Renseignez les informations du produit et ajoutez au moins une photo. L’annonce est publiée immédiatement en ligne."
      />
      <EspaceSection title="Détails du produit">
        <ProductForm mode="create" categories={options} />
      </EspaceSection>
    </div>
  );
}
