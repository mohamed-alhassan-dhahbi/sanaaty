import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { AdminReportActions } from "@/components/espace/admin/AdminReportActions";
import {
  EspaceLoadError,
  EspacePageHeader,
} from "@/components/espace/EspaceUI";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { apiGet, ApiError } from "@/lib/api";
import { loadAdmin, loginHref } from "@/lib/espace";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
  ROLE_LABELS,
  formatDateTime,
} from "@/lib/labels";
import {
  readEnumParam,
  readPageParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  AdminPageResponse,
  AdminReport,
  ReportStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Signalements — Administration Sana3ty",
};

const PAGE_SIZE = 10;

const REPORT_STATUSES: readonly ReportStatus[] = [
  "OPEN",
  "IN_REVIEW",
  "RESOLVED",
  "REJECTED",
];

function reportStatusVariant(status: ReportStatus) {
  if (status === "OPEN") return "lowStock" as const;
  if (status === "IN_REVIEW") return "onOrder" as const;
  if (status === "RESOLVED") return "verified" as const;
  return "neutral" as const;
}

function targetHref(report: AdminReport): string | null {
  if (report.targetType === "PRODUCT") return `/produits/${report.targetId}`;
  if (report.targetType === "SHOP") return `/boutiques/${report.targetId}`;
  if (report.targetType === "ARTISAN") return `/artisans/${report.targetId}`;
  return null;
}

interface AdminSignalementsPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function AdminSignalementsPage({
  searchParams,
}: AdminSignalementsPageProps) {
  const context = await loadAdmin("/espace/admin/signalements");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const raw = await searchParams;
  const status = readEnumParam(raw, "status", REPORT_STATUSES);
  const page = readPageParam(raw);

  let reports: AdminPageResponse<AdminReport>;
  try {
    reports = await apiGet<AdminPageResponse<AdminReport>>(
      "/api/admin/reports",
      { status, page, size: PAGE_SIZE },
      session.token,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/admin/signalements"));
    }
    return (
      <EspaceLoadError message="Impossible de charger les signalements pour le moment. Réessayez plus tard." />
    );
  }

  const filters: FilterValues = { status };

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Signalements"
        description="Consultez les signalements envoyés par les clients et artisans, puis mettez-les en cours, traitez-les ou rejetez-les."
      />

      <form
        method="get"
        action="/espace/admin/signalements"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm"
      >
        <div className="flex min-w-56 flex-col gap-1">
          <label
            htmlFor="admin-report-status"
            className="text-secondary-body font-medium text-brand-black"
          >
            Statut
          </label>
          <select
            id="admin-report-status"
            name="status"
            defaultValue={status ?? ""}
            className={FIELD_CONTROL_CLASSES}
          >
            <option value="">Tous les statuts</option>
            {REPORT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {REPORT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" size="sm">
          Filtrer
        </Button>
        <Link
          href="/espace/admin/signalements"
          className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
        >
          Réinitialiser
        </Link>
      </form>

      {reports.totalElements === 0 ? (
        <EmptyState
          title="Aucun signalement trouvé"
          description="Modifiez le filtre de statut pour afficher d’autres signalements."
        />
      ) : (
        <>
          <p className="text-secondary-body text-neutral-700">
            {reports.totalElements} signalement(s) trouvé(s)
          </p>
          <ul className="space-y-4">
            {reports.content.map((report) => {
              const href = targetHref(report);
              const terminal =
                report.status === "RESOLVED" || report.status === "REJECTED";
              return (
                <li
                  key={report.id}
                  className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h2 className="text-h4 text-brand-primary">
                        {REPORT_REASON_LABELS[report.reason]}
                      </h2>
                      <p className="text-caption text-neutral-600">
                        Créé le {formatDateTime(report.createdAt)}
                        {report.updatedAt
                          ? ` · Mis à jour le ${formatDateTime(report.updatedAt)}`
                          : ""}
                      </p>
                    </div>
                    <Badge variant={reportStatusVariant(report.status)}>
                      {REPORT_STATUS_LABELS[report.status]}
                    </Badge>
                  </div>

                  <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-brand-black">Cible</dt>
                      <dd>
                        {REPORT_TARGET_LABELS[report.targetType]}
                        {" — "}
                        {href ? (
                          <Link
                            href={href}
                            className="font-medium text-brand-primary hover:underline"
                          >
                            {report.targetId}
                          </Link>
                        ) : (
                          report.targetId
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-brand-black">
                        Déclarant
                      </dt>
                      <dd>
                        {report.reporterType === "CUSTOMER"
                          ? ROLE_LABELS.CUSTOMER
                          : ROLE_LABELS.ARTISAN}{" "}
                        — {report.reporterId}
                      </dd>
                    </div>
                  </dl>

                  {report.details && (
                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                      <p className="text-caption font-medium text-brand-black">
                        Détails du signalement
                      </p>
                      <p className="mt-1 whitespace-pre-line text-secondary-body text-neutral-800">
                        {report.details}
                      </p>
                    </div>
                  )}

                  {report.adminNote && (
                    <div className="rounded-xl border border-brand-cyan/50 bg-[#66BFD4]/10 p-3">
                      <p className="text-caption font-medium text-brand-primary">
                        Note admin
                      </p>
                      <p className="mt-1 whitespace-pre-line text-secondary-body text-neutral-800">
                        {report.adminNote}
                      </p>
                    </div>
                  )}

                  {terminal ? (
                    <p className="text-caption text-neutral-600">
                      Ce signalement est clôturé et ne peut plus être modifié.
                    </p>
                  ) : (
                    <AdminReportActions
                      reportId={report.id}
                      status={report.status}
                      currentNote={report.adminNote}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination
            page={reports.page}
            totalPages={reports.totalPages}
            basePath="/espace/admin/signalements"
            params={filters}
          />
        </>
      )}
    </div>
  );
}
