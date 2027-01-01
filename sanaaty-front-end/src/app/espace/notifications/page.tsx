import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { Pagination } from "@/components/catalog/Pagination";
import { EspaceLoadError, EspacePageHeader } from "@/components/espace/EspaceUI";
import {
  MarkAllNotificationsReadButton,
  MarkNotificationReadButton,
} from "@/components/espace/NotificationListActions";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { loadEspace, redirectIfUnauthorized } from "@/lib/espace";
import { formatDateTime } from "@/lib/labels";
import {
  readPageParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type { NotificationItem, NotificationPage } from "@/lib/types";

export const metadata: Metadata = {
  title: "Notifications — Sana3ty",
};

const PAGE_SIZE = 15;

function destinationFor(item: NotificationItem): { href: string; label: string } | null {
  if (item.referenceType === "SERVICE_REQUEST") {
    return { href: "/espace/demandes", label: "Voir les demandes" };
  }
  if (item.referenceType === "ARTISAN") {
    return { href: "/espace/admin/utilisateurs", label: "Voir les utilisateurs" };
  }
  if (item.referenceType === "REPORT") {
    return { href: "/espace/admin/signalements", label: "Voir les signalements" };
  }
  if (item.referenceType === "CAMPAIGN") {
    return { href: "/espace/admin/campagnes", label: "Voir les campagnes" };
  }
  return null;
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await loadEspace("/espace/notifications");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const params = await searchParams;
  const page = readPageParam(params);
  const currentFilters: FilterValues = {};

  let data: NotificationPage;
  try {
    data = await apiGet<NotificationPage>(
      "/api/notifications",
      { page, size: PAGE_SIZE },
      session.token,
    );
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      redirectIfUnauthorized(error, "/espace/notifications");
    }
    return (
      <div className="space-y-6">
        <EspacePageHeader title="Notifications" />
        <EspaceLoadError message="Impossible de charger vos notifications." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <EspacePageHeader
          title="Notifications"
          description={
            data.unreadCount > 0
              ? `${data.unreadCount} notification${data.unreadCount > 1 ? "s" : ""} non lue${data.unreadCount > 1 ? "s" : ""}.`
              : "Toutes vos notifications sont lues."
          }
        />
        <MarkAllNotificationsReadButton unreadCount={data.unreadCount} />
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          title="Aucune notification"
          description="Vous recevrez ici les alertes concernant vos demandes et votre activité."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => {
            const target = destinationFor(item);
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  item.read
                    ? "border-neutral-200 bg-brand-white"
                    : "border-brand-cyan bg-[#66BFD4]/10"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-brand-black">
                        {item.title}
                      </h2>
                      {!item.read && <Badge variant="inStock">Nouveau</Badge>}
                    </div>
                    <p className="text-secondary-body text-neutral-700">
                      {item.message}
                    </p>
                    <p className="text-caption text-neutral-500">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <MarkNotificationReadButton id={item.id} read={item.read} />
                    {target && (
                      <Link
                        href={target.href}
                        className="text-xs font-medium text-brand-primary hover:underline"
                      >
                        {target.label} →
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {data.totalPages > 1 && (
        <Pagination
          basePath="/espace/notifications"
          page={data.page}
          totalPages={data.totalPages}
          params={currentFilters}
        />
      )}
    </div>
  );
}
