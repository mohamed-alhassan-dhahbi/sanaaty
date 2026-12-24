import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { AdminActionButton } from "@/components/espace/admin/AdminActionButton";
import {
  EspaceLoadError,
  EspacePageHeader,
} from "@/components/espace/EspaceUI";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { apiGet, ApiError } from "@/lib/api";
import { loadAdmin, loginHref } from "@/lib/espace";
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_TARGET_LABELS,
  formatDateTime,
  formatPrice,
} from "@/lib/labels";
import {
  readEnumParam,
  readPageParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  AdminPageResponse,
  Campaign,
  CampaignStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Campagnes — Administration Sana3ty",
};

const PAGE_SIZE = 10;

const CAMPAIGN_STATUSES: readonly CampaignStatus[] = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "ENDED",
];

function campaignStatusVariant(status: CampaignStatus) {
  if (status === "PENDING_APPROVAL") return "onOrder" as const;
  if (status === "ACTIVE") return "inStock" as const;
  if (status === "SUSPENDED") return "outOfStock" as const;
  if (status === "ENDED") return "sold" as const;
  return "neutral" as const;
}

interface AdminCampagnesPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function AdminCampagnesPage({
  searchParams,
}: AdminCampagnesPageProps) {
  const context = await loadAdmin("/espace/admin/campagnes");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const raw = await searchParams;
  const status = readEnumParam(raw, "status", CAMPAIGN_STATUSES);
  const page = readPageParam(raw);

  let campaigns: AdminPageResponse<Campaign>;
  try {
    campaigns = await apiGet<AdminPageResponse<Campaign>>(
      "/api/admin/campaigns",
      { status, page, size: PAGE_SIZE },
      session.token,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/admin/campagnes"));
    }
    return (
      <EspaceLoadError message="Impossible de charger les campagnes pour le moment. Réessayez plus tard." />
    );
  }

  const filters: FilterValues = { status };

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Campagnes sponsorisées"
        description="Approuvez, suspendez ou terminez les campagnes créées par les boutiques, et expirez les campagnes arrivées à échéance."
        actions={
          <AdminActionButton
            endpoint="admin/campaigns/expire"
            method="POST"
            label="Expirer les campagnes échues"
            confirmLabel="Confirmer l’expiration des campagnes échues"
            variant="primary"
            size="md"
            successMessage="Campagnes échues mises à jour."
          />
        }
      />

      <form
        method="get"
        action="/espace/admin/campagnes"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm"
      >
        <div className="flex min-w-56 flex-col gap-1">
          <label
            htmlFor="admin-campaign-status"
            className="text-secondary-body font-medium text-brand-black"
          >
            Statut
          </label>
          <select
            id="admin-campaign-status"
            name="status"
            defaultValue={status ?? ""}
            className={FIELD_CONTROL_CLASSES}
          >
            <option value="">Tous les statuts</option>
            {CAMPAIGN_STATUSES.map((value) => (
              <option key={value} value={value}>
                {CAMPAIGN_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" size="sm">
          Filtrer
        </Button>
        <Link
          href="/espace/admin/campagnes"
          className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
        >
          Réinitialiser
        </Link>
      </form>

      {campaigns.totalElements === 0 ? (
        <EmptyState
          title="Aucune campagne trouvée"
          description="Modifiez le filtre de statut pour afficher d’autres campagnes."
        />
      ) : (
        <>
          <p className="text-secondary-body text-neutral-700">
            {campaigns.totalElements} campagne(s) trouvée(s)
          </p>
          <ul className="space-y-4">
            {campaigns.content.map((campaign) => (
              <li
                key={campaign.id}
                className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="text-h4 text-brand-primary">
                      {campaign.title}
                    </h2>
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
                    <dt className="font-medium text-brand-black">Boutique</dt>
                    <dd>
                      <Link
                        href={`/boutiques/${campaign.shopId}`}
                        className="font-medium text-brand-primary hover:underline"
                      >
                        {campaign.shopId}
                      </Link>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-brand-black">Cible</dt>
                    <dd>
                      {CAMPAIGN_TARGET_LABELS[campaign.targetType]}
                      {campaign.targetType === "PRODUCT" && campaign.productId && (
                        <>
                          {" — "}
                          <Link
                            href={`/produits/${campaign.productId}`}
                            className="font-medium text-brand-primary hover:underline"
                          >
                            {campaign.productId}
                          </Link>
                        </>
                      )}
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

                <div className="flex flex-wrap items-start gap-4">
                  {(campaign.status === "PENDING_APPROVAL" ||
                    campaign.status === "SUSPENDED") && (
                    <AdminActionButton
                      endpoint={`admin/campaigns/${campaign.id}/approve`}
                      method="PATCH"
                      label="Approuver"
                      confirmLabel="Confirmer l’approbation"
                      variant="primary"
                      successMessage="Campagne approuvée."
                    />
                  )}
                  {(campaign.status === "PENDING_APPROVAL" ||
                    campaign.status === "ACTIVE") && (
                    <AdminActionButton
                      endpoint={`admin/campaigns/${campaign.id}/suspend`}
                      method="PATCH"
                      label="Suspendre"
                      confirmLabel="Confirmer la suspension"
                      variant="outline"
                      successMessage="Campagne suspendue."
                    />
                  )}
                  {campaign.status !== "ENDED" && (
                    <AdminActionButton
                      endpoint={`admin/campaigns/${campaign.id}/end`}
                      method="PATCH"
                      label="Terminer"
                      confirmLabel="Confirmer la fin de la campagne"
                      variant="outline"
                      successMessage="Campagne terminée."
                    />
                  )}
                  {campaign.status === "ENDED" && (
                    <p className="text-caption text-neutral-600">
                      Campagne terminée : aucune action supplémentaire
                      n’est possible.
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={campaigns.page}
            totalPages={campaigns.totalPages}
            basePath="/espace/admin/campagnes"
            params={filters}
          />
        </>
      )}
    </div>
  );
}
