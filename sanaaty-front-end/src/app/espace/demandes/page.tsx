import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { Pagination } from "@/components/catalog/Pagination";
import { EspaceLoadError, EspacePageHeader } from "@/components/espace/EspaceUI";
import { ServiceRequestActions } from "@/components/espace/ServiceRequestActions";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadEspace, redirectIfUnauthorized } from "@/lib/espace";
import {
  REQUEST_STATUS_LABELS,
  formatDateTime,
  formatLocalDate,
} from "@/lib/labels";
import {
  readPageParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  ArtisanPublic,
  PageResponse,
  ServiceRequest,
  ServiceRequestStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Mes demandes — Sana3ty",
};

const PAGE_SIZE = 10;

function statusVariant(status: ServiceRequestStatus) {
  if (status === "NEW") return "lowStock" as const;
  if (status === "CONSULTED") return "inStock" as const;
  if (status === "ACCEPTED") return "verified" as const;
  if (status === "REFUSED") return "outOfStock" as const;
  if (status === "CLOSED") return "sold" as const;
  return "neutral" as const;
}

interface DemandesPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function EspaceDemandesPage({
  searchParams,
}: DemandesPageProps) {
  const context = await loadEspace("/espace/demandes");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;
  const role = session.user.role;
  if (role === "ADMIN") {
    redirect("/espace");
  }

  const raw = await searchParams;
  const page = readPageParam(raw);

  let requests: PageResponse<ServiceRequest>;
  try {
    requests = await apiGet<PageResponse<ServiceRequest>>(
      role === "ARTISAN"
        ? "/api/artisans/me/service-requests"
        : "/api/service-requests/me",
      { page, size: PAGE_SIZE },
      session.token,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirectIfUnauthorized(error, "/espace/demandes");
    }
    return (
      <EspaceLoadError message="Impossible de charger vos demandes pour le moment. Réessayez plus tard." />
    );
  }

  const artisanNames = new Map<string, ArtisanPublic | null>();
  if (role === "CUSTOMER") {
    const uniqueIds = Array.from(
      new Set(requests.content.map((request) => request.artisanId)),
    );
    const lookups = await Promise.all(
      uniqueIds.map(async (artisanId) => {
        try {
          return {
            artisanId,
            artisan: await apiGet<ArtisanPublic>(`/api/artisans/${artisanId}`),
          };
        } catch {
          return { artisanId, artisan: null };
        }
      }),
    );
    for (const lookup of lookups) {
      artisanNames.set(lookup.artisanId, lookup.artisan);
    }
  }

  const isArtisan = role === "ARTISAN";
  const filters: FilterValues = {};

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title={isArtisan ? "Demandes reçues" : "Mes demandes"}
        description={
          isArtisan
            ? "Consultez les demandes envoyées par les clients et répondez-y. Ouvrir cette liste marque les nouvelles demandes comme consultées."
            : "Suivez l’avancement des demandes de service que vous avez envoyées aux artisans."
        }
      />

      {requests.totalElements === 0 ? (
        <EmptyState
          title={
            isArtisan
              ? "Aucune demande reçue pour le moment"
              : "Aucune demande envoyée pour le moment"
          }
          description={
            isArtisan
              ? "Les demandes de service envoyées par les clients apparaîtront ici."
              : "Trouvez un artisan et envoyez-lui une demande de service depuis sa fiche."
          }
        >
          {!isArtisan && (
            <Link
              href="/artisans"
              className="inline-flex min-h-11 items-center rounded-lg bg-brand-primary px-5 text-sm font-medium text-brand-white transition-colors hover:bg-[#140f4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
            >
              Trouver un artisan
            </Link>
          )}
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-4">
            {requests.content.map((request) => {
              const artisan = artisanNames.get(request.artisanId);
              return (
                <li
                  key={request.id}
                  className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h2 className="text-h4 text-brand-primary">
                        {request.title && request.title.trim().length > 0
                          ? request.title
                          : "Demande de service"}
                      </h2>
                      <p className="text-caption text-neutral-600">
                        Envoyée le {formatDateTime(request.createdAt)}
                      </p>
                    </div>
                    <Badge variant={statusVariant(request.status)}>
                      {REQUEST_STATUS_LABELS[request.status]}
                    </Badge>
                  </div>

                  {!isArtisan && (
                    <p className="text-secondary-body text-neutral-700">
                      Artisan :{" "}
                      {artisan ? (
                        <Link
                          href={`/artisans/${artisan.id}`}
                          className="font-medium text-brand-primary hover:underline"
                        >
                          {artisan.firstName} {artisan.lastName}
                        </Link>
                      ) : (
                        <span>fiche indisponible</span>
                      )}
                    </p>
                  )}

                  <p className="whitespace-pre-line text-body text-neutral-800">
                    {request.description}
                  </p>

                  <dl className="grid gap-2 rounded-xl border border-neutral-200 p-3 text-secondary-body text-neutral-700 sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-brand-black">
                        Localisation
                      </dt>
                      <dd>
                        {request.locationCity} — {request.locationArea}
                      </dd>
                    </div>
                    {request.locationDirections && (
                      <div>
                        <dt className="font-medium text-brand-black">
                          Indications d’accès
                        </dt>
                        <dd>{request.locationDirections}</dd>
                      </div>
                    )}
                    {(request.preferredStartDate ||
                      request.preferredEndDate) && (
                      <div>
                        <dt className="font-medium text-brand-black">
                          Période souhaitée
                        </dt>
                        <dd>
                          {request.preferredStartDate
                            ? formatLocalDate(request.preferredStartDate)
                            : "Dès que possible"}
                          {" → "}
                          {request.preferredEndDate
                            ? formatLocalDate(request.preferredEndDate)
                            : "sans date de fin"}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <ServiceRequestActions
                    requestId={request.id}
                    status={request.status}
                    role={role}
                  />
                </li>
              );
            })}
          </ul>
          <Pagination
            page={requests.page}
            totalPages={requests.totalPages}
            basePath="/espace/demandes"
            params={filters}
          />
        </>
      )}
    </div>
  );
}
