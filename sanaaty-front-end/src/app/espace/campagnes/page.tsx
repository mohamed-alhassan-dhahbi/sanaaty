import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import {
  EspaceLoadError,
  EspacePageHeader,
  EspaceSection,
} from "@/components/espace/EspaceUI";
import { CampaignActions } from "@/components/espace/CampaignActions";
import { CampaignForm } from "@/components/espace/CampaignForm";
import { NoticeBox } from "@/components/espace/NoticeBox";
import { Badge } from "@/components/ui/Badge";
import { PRIMARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { getShopOrNull, loadEspace, loginHref } from "@/lib/espace";
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_TARGET_LABELS,
  formatDateTime,
  formatPrice,
} from "@/lib/labels";
import type {
  Campaign,
  CampaignStatus,
  OwnedProduct,
  ShopPrivate,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Mes campagnes — Sana3ty",
};

function campaignStatusVariant(status: CampaignStatus) {
  if (status === "PENDING_APPROVAL") return "onOrder" as const;
  if (status === "ACTIVE") return "inStock" as const;
  if (status === "SUSPENDED") return "outOfStock" as const;
  if (status === "ENDED") return "sold" as const;
  return "neutral" as const;
}

export default async function EspaceCampagnesPage() {
  const context = await loadEspace("/espace/campagnes");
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
      redirect(loginHref("/espace/campagnes"));
    }
    return (
      <EspaceLoadError message="Impossible de vérifier votre boutique pour le moment. Réessayez plus tard." />
    );
  }

  if (!shop) {
    return (
      <div className="space-y-6">
        <EspacePageHeader
          title="Mes campagnes"
          description="Créez des campagnes sponsorisées pour mettre en avant votre boutique ou vos produits."
        />
        <EmptyState
          title="Créez votre boutique pour lancer des campagnes"
          description="Un profil boutique est nécessaire pour créer et soumettre des campagnes sponsorisées."
        >
          <Link href="/espace/boutique" className={PRIMARY_LINK_CLASSES}>
            Créer ma boutique
          </Link>
        </EmptyState>
      </div>
    );
  }

  let campaigns: Campaign[];
  let products: OwnedProduct[];
  try {
    [campaigns, products] = await Promise.all([
      apiGet<Campaign[]>("/api/campaigns/me", {}, session.token),
      apiGet<OwnedProduct[]>("/api/products/me", {}, session.token),
    ]);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/campagnes"));
    }
    return (
      <EspaceLoadError message="Impossible de charger vos campagnes pour le moment. Réessayez plus tard." />
    );
  }

  const productNames = new Map(
    products.map((product) => [product.id, product.name]),
  );
  const shopSuspended = shop.verificationStatus === "SUSPENDED";

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Mes campagnes"
        description="Créez des campagnes sponsorisées pour mettre en avant votre boutique ou l’un de vos produits. Chaque campagne est soumise à validation avant sa diffusion."
      />

      {shopSuspended && (
        <NoticeBox
          notice={{
            kind: "error",
            message:
              "Votre boutique est suspendue : ses campagnes ne sont pas diffusées tant que la suspension est active.",
          }}
        />
      )}

      <EspaceSection
        title="Créer une campagne"
        description="La campagne est enregistrée en brouillon, puis soumise à validation par l’équipe Sana3ty."
      >
        <CampaignForm products={products} />
      </EspaceSection>

      <EspaceSection title="Mes campagnes">
        {campaigns.length === 0 ? (
          <EmptyState
            title="Aucune campagne pour le moment"
            description="Créez votre première campagne sponsorisée avec le formulaire ci-dessus."
          />
        ) : (
          <ul className="space-y-4">
            {campaigns.map((campaign) => (
              <li
                key={campaign.id}
                className="space-y-3 rounded-xl border border-neutral-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-h4 text-brand-primary">
                      {campaign.title}
                    </h3>
                    <p className="text-caption text-neutral-600">
                      Créée le {formatDateTime(campaign.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={campaignStatusVariant(campaign.status)}>
                      {CAMPAIGN_STATUS_LABELS[campaign.status]}
                    </Badge>
                    <Badge variant="sponsored">{campaign.sponsoredLabel}</Badge>
                  </div>
                </div>

                <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2">
                  <div>
                    <dt className="font-medium text-brand-black">Cible</dt>
                    <dd>
                      {CAMPAIGN_TARGET_LABELS[campaign.targetType]}
                      {campaign.targetType === "PRODUCT" &&
                      campaign.productId
                        ? ` — ${productNames.get(campaign.productId) ?? "produit indisponible"}`
                        : campaign.targetType === "SHOP"
                          ? ` — ${shop.tradeName}`
                          : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-brand-black">Budget</dt>
                    <dd>{formatPrice(campaign.budgetDt)}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-brand-black">Période</dt>
                    <dd>
                      Du {formatDateTime(campaign.startsAt)} au{" "}
                      {formatDateTime(campaign.endsAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-brand-black">
                      Performances
                    </dt>
                    <dd>
                      {campaign.impressionCount} impression(s) ·{" "}
                      {campaign.clickCount} clic(s)
                    </dd>
                  </div>
                </dl>

                <CampaignActions
                  campaignId={campaign.id}
                  status={campaign.status}
                />
              </li>
            ))}
          </ul>
        )}
      </EspaceSection>
    </div>
  );
}
