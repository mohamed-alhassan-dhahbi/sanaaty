import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EspaceLoadError, EspacePageHeader, EspaceSection } from "@/components/espace/EspaceUI";
import { ShopForm } from "@/components/espace/ShopForm";
import { ApiError } from "@/lib/api";
import { getShopOrNull, loadEspace, redirectIfUnauthorized } from "@/lib/espace";
import type { ShopPrivate } from "@/lib/types";

export const metadata: Metadata = {
  title: "Ma boutique — Sana3ty",
};

export default async function EspaceBoutiquePage() {
  const context = await loadEspace("/espace/boutique");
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
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      redirectIfUnauthorized(error, "/espace/boutique");
    }
    return (
      <EspaceLoadError message="Impossible de charger votre boutique pour le moment. Réessayez plus tard." />
    );
  }

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Ma boutique"
        description="Créez ou mettez à jour votre profil boutique. Une boutique est nécessaire pour publier des annonces et lancer des campagnes."
      />
      <EspaceSection
        title={shop ? "Profil boutique" : "Créer ma boutique"}
        description={
          shop
            ? "L’adresse complète reste privée ; seule l’adresse publique est affichée sur votre boutique."
            : "Une nouvelle boutique est créée en attente de vérification avant d’être mise en avant."
        }
      >
        <ShopForm initialShop={shop} role={session.user.role} />
      </EspaceSection>
    </div>
  );
}
