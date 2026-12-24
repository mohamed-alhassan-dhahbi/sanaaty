import type { Metadata } from "next";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { Pagination } from "@/components/catalog/Pagination";
import {
  EspaceLoadError,
  EspacePageHeader,
} from "@/components/espace/EspaceUI";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadAdmin, loginHref } from "@/lib/espace";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_TARGET_LABELS,
  formatDateTime,
} from "@/lib/labels";
import { readPageParam, type SearchParams } from "@/lib/search-params";
import type { AdminAuditLog, AdminPageResponse } from "@/lib/types";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Journal d’activité — Administration Sana3ty",
};

const PAGE_SIZE = 20;

interface AdminJournalPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function AdminJournalPage({
  searchParams,
}: AdminJournalPageProps) {
  const context = await loadAdmin("/espace/admin/journal");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const raw = await searchParams;
  const page = readPageParam(raw);

  let logs: AdminPageResponse<AdminAuditLog>;
  try {
    logs = await apiGet<AdminPageResponse<AdminAuditLog>>(
      "/api/admin/audit-logs",
      { page, size: PAGE_SIZE },
      session.token,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/admin/journal"));
    }
    return (
      <EspaceLoadError message="Impossible de charger le journal d’activité pour le moment. Réessayez plus tard." />
    );
  }

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Journal d’activité"
        description="Historique des actions de modération et de traitement des signalements effectuées par les administrateurs."
      />

      {logs.totalElements === 0 ? (
        <EmptyState
          title="Aucune activité enregistrée"
          description="Les actions de modération et de traitement des signalements apparaîtront ici."
        />
      ) : (
        <>
          <p className="text-secondary-body text-neutral-700">
            {logs.totalElements} entrée(s) au journal
          </p>
          <ul className="space-y-3">
            {logs.content.map((log) => (
              <li
                key={log.id}
                className="space-y-2 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="text-body font-medium text-brand-black">
                      {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                    </h2>
                    <p className="text-caption text-neutral-600">
                      {formatDateTime(log.createdAt)}
                    </p>
                  </div>
                  <Badge variant="neutral">
                    {AUDIT_TARGET_LABELS[log.targetType] ?? log.targetType}
                  </Badge>
                </div>
                <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2">
                  <div>
                    <dt className="font-medium text-brand-black">Cible</dt>
                    <dd className="break-all">{log.targetId}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-brand-black">
                      Administrateur
                    </dt>
                    <dd className="break-all">{log.adminId}</dd>
                  </div>
                </dl>
                {log.note && (
                  <p className="whitespace-pre-line rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-secondary-body text-neutral-800">
                    {log.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Pagination
            page={logs.page}
            totalPages={logs.totalPages}
            basePath="/espace/admin/journal"
            params={{}}
          />
        </>
      )}
    </div>
  );
}
