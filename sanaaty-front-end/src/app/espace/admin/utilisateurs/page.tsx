import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { AdminActionButton } from "@/components/espace/admin/AdminActionButton";
import { AdminVerificationSelect } from "@/components/espace/admin/AdminVerificationSelect";
import {
  EspaceLoadError,
  EspacePageHeader,
} from "@/components/espace/EspaceUI";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { apiGet, ApiError } from "@/lib/api";
import { loadAdmin, loginHref } from "@/lib/espace";
import {
  ARTISAN_VERIFICATION_LABELS,
  USER_STATUS_LABELS,
  formatDateTime,
} from "@/lib/labels";
import {
  readEnumParam,
  readPageParam,
  readParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  AdminArtisan,
  AdminCustomer,
  AdminPageResponse,
  UserStatus,
  VerificationStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Utilisateurs — Administration Sana3ty",
};

const PAGE_SIZE = 10;

const ACCOUNT_STATUSES: readonly UserStatus[] = ["ACTIVE", "SUSPENDED"];
const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];

type UserTab = "clients" | "artisans";

function statusVariant(status: UserStatus) {
  if (status === "ACTIVE") return "inStock" as const;
  if (status === "SUSPENDED") return "outOfStock" as const;
  return "neutral" as const;
}

function verificationVariant(status: VerificationStatus) {
  if (status === "APPROVED") return "verified" as const;
  if (status === "REJECTED") return "outOfStock" as const;
  return "lowStock" as const;
}

interface AdminUsersPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function AdminUtilisateursPage({
  searchParams,
}: AdminUsersPageProps) {
  const context = await loadAdmin("/espace/admin/utilisateurs");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const raw = await searchParams;
  const type: UserTab = readParam(raw, "type") === "artisans" ? "artisans" : "clients";
  const status = readEnumParam(raw, "status", ACCOUNT_STATUSES);
  const verificationStatus =
    type === "artisans"
      ? readEnumParam(raw, "verificationStatus", VERIFICATION_STATUSES)
      : undefined;
  const q = readParam(raw, "q")?.slice(0, 100);
  const page = readPageParam(raw);

  let customers: AdminPageResponse<AdminCustomer> | null = null;
  let artisans: AdminPageResponse<AdminArtisan> | null = null;
  try {
    if (type === "clients") {
      customers = await apiGet<AdminPageResponse<AdminCustomer>>(
        "/api/admin/customers",
        { status, q, page, size: PAGE_SIZE },
        session.token,
      );
    } else {
      artisans = await apiGet<AdminPageResponse<AdminArtisan>>(
        "/api/admin/artisans",
        { status, verificationStatus, q, page, size: PAGE_SIZE },
        session.token,
      );
    }
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/admin/utilisateurs"));
    }
    return (
      <EspaceLoadError message="Impossible de charger les comptes pour le moment. Réessayez plus tard." />
    );
  }

  const result = customers ?? artisans;
  const filters: FilterValues = {
    type,
    status,
    verificationStatus,
    q,
  };
  const tabClasses = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
      active
        ? "bg-brand-primary text-brand-white"
        : "border border-neutral-300 text-brand-black hover:bg-neutral-100"
    }`;

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title="Utilisateurs"
        description="Consultez les comptes clients et artisans, activez ou suspendez un compte et suivez la vérification des artisans."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/espace/admin/utilisateurs?type=clients"
          className={tabClasses(type === "clients")}
          aria-current={type === "clients" ? "page" : undefined}
        >
          Clients
        </Link>
        <Link
          href="/espace/admin/utilisateurs?type=artisans"
          className={tabClasses(type === "artisans")}
          aria-current={type === "artisans" ? "page" : undefined}
        >
          Artisans
        </Link>
      </div>

      <form
        method="get"
        action="/espace/admin/utilisateurs"
        className="grid gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
      >
        <input type="hidden" name="type" value={type} />
        <div className="flex flex-col gap-1">
          <label
            htmlFor="admin-user-status"
            className="text-secondary-body font-medium text-brand-black"
          >
            Statut du compte
          </label>
          <select
            id="admin-user-status"
            name="status"
            defaultValue={status ?? ""}
            className={FIELD_CONTROL_CLASSES}
          >
            <option value="">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="SUSPENDED">Suspendu</option>
          </select>
        </div>
        {type === "artisans" && (
          <div className="flex flex-col gap-1">
            <label
              htmlFor="admin-artisan-verification"
              className="text-secondary-body font-medium text-brand-black"
            >
              Vérification artisan
            </label>
            <select
              id="admin-artisan-verification"
              name="verificationStatus"
              defaultValue={verificationStatus ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Toutes</option>
              <option value="PENDING">En attente</option>
              <option value="APPROVED">Vérifié</option>
              <option value="REJECTED">Refusée</option>
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="admin-user-q"
            className="text-secondary-body font-medium text-brand-black"
          >
            Recherche
          </label>
          <input
            id="admin-user-q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={q ?? ""}
            placeholder="Nom, e-mail, téléphone…"
            className={FIELD_CONTROL_CLASSES}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            Filtrer
          </Button>
          <Link
            href={`/espace/admin/utilisateurs?type=${type}`}
            className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            Réinitialiser
          </Link>
        </div>
      </form>

      {!result || result.totalElements === 0 ? (
        <EmptyState
          title="Aucun compte trouvé"
          description="Modifiez les filtres ou la recherche pour afficher des comptes."
        />
      ) : (
        <>
          <p className="text-secondary-body text-neutral-700">
            {result.totalElements} compte(s) trouvé(s)
          </p>
          <ul className="space-y-4">
            {type === "clients"
              ? customers!.content.map((customer) => (
                  <li
                    key={customer.id}
                    className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h2 className="text-h4 text-brand-primary">
                          {customer.firstName} {customer.lastName}
                        </h2>
                        <p className="text-caption text-neutral-600">
                          Inscrit le {formatDateTime(customer.createdAt)}
                          {customer.lastLoginAt
                            ? ` · Dernière connexion le ${formatDateTime(customer.lastLoginAt)}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={statusVariant(customer.status)}>
                          {USER_STATUS_LABELS[customer.status]}
                        </Badge>
                        <Badge
                          variant={customer.emailVerified ? "verified" : "lowStock"}
                        >
                          {customer.emailVerified
                            ? "E-mail vérifié"
                            : "E-mail non vérifié"}
                        </Badge>
                      </div>
                    </div>
                    <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-brand-black">E-mail</dt>
                        <dd>{customer.email ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">
                          Téléphone
                        </dt>
                        <dd>{customer.phone}</dd>
                      </div>
                    </dl>
                    <AdminActionButton
                      endpoint={`admin/customers/${customer.id}/status`}
                      method="PATCH"
                      body={{
                        status:
                          customer.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                      }}
                      label={
                        customer.status === "ACTIVE"
                          ? "Suspendre le compte"
                          : "Réactiver le compte"
                      }
                      confirmLabel={
                        customer.status === "ACTIVE"
                          ? "Confirmer la suspension"
                          : "Confirmer la réactivation"
                      }
                      variant={
                        customer.status === "ACTIVE" ? "outline" : "primary"
                      }
                      successMessage="Statut du compte mis à jour."
                    />
                  </li>
                ))
              : artisans!.content.map((artisan) => (
                  <li
                    key={artisan.id}
                    className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h2 className="text-h4 text-brand-primary">
                          {artisan.firstName} {artisan.lastName}
                        </h2>
                        <p className="text-caption text-neutral-600">
                          Inscrit le {formatDateTime(artisan.createdAt)}
                          {artisan.lastLoginAt
                            ? ` · Dernière connexion le ${formatDateTime(artisan.lastLoginAt)}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={statusVariant(artisan.status)}>
                          {USER_STATUS_LABELS[artisan.status]}
                        </Badge>
                        <Badge
                          variant={verificationVariant(artisan.verificationStatus)}
                        >
                          {ARTISAN_VERIFICATION_LABELS[artisan.verificationStatus]}
                        </Badge>
                      </div>
                    </div>
                    <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="font-medium text-brand-black">E-mail</dt>
                        <dd>{artisan.email ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">
                          Téléphone
                        </dt>
                        <dd>{artisan.phone}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">Métier</dt>
                        <dd>{artisan.tradeName ?? "Non renseigné"}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">
                          Fiche publique
                        </dt>
                        <dd>
                          <Link
                            href={`/artisans/${artisan.id}`}
                            className="font-medium text-brand-primary hover:underline"
                          >
                            Voir la fiche →
                          </Link>
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap items-end gap-4">
                      <AdminVerificationSelect
                        resource="artisans"
                        id={artisan.id}
                        initialValue={artisan.verificationStatus}
                        label="Statut de vérification artisan"
                        options={[
                          {
                            value: "PENDING",
                            label: ARTISAN_VERIFICATION_LABELS.PENDING,
                          },
                          {
                            value: "APPROVED",
                            label: ARTISAN_VERIFICATION_LABELS.APPROVED,
                          },
                          {
                            value: "REJECTED",
                            label: ARTISAN_VERIFICATION_LABELS.REJECTED,
                          },
                        ]}
                      />
                      <AdminActionButton
                        endpoint={`admin/artisans/${artisan.id}/status`}
                        method="PATCH"
                        body={{
                          status:
                            artisan.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                        }}
                        label={
                          artisan.status === "ACTIVE"
                            ? "Suspendre le compte"
                            : "Réactiver le compte"
                        }
                        confirmLabel={
                          artisan.status === "ACTIVE"
                            ? "Confirmer la suspension"
                            : "Confirmer la réactivation"
                        }
                        variant={
                          artisan.status === "ACTIVE" ? "outline" : "primary"
                        }
                        successMessage="Statut du compte mis à jour."
                      />
                    </div>
                  </li>
                ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath="/espace/admin/utilisateurs"
            params={filters}
          />
        </>
      )}
    </div>
  );
}
