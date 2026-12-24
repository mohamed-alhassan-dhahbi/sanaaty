import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { Pagination } from "@/components/catalog/Pagination";
import { AdminModerationForm } from "@/components/espace/admin/AdminModerationForm";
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
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  MODERATION_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
  SELLER_TYPE_LABELS,
  SHOP_VERIFICATION_STATUS_LABELS,
  formatDateTime,
  formatPrice,
} from "@/lib/labels";
import {
  readEnumParam,
  readPageParam,
  readParam,
  type FilterValues,
  type SearchParams,
} from "@/lib/search-params";
import type {
  AdminPageResponse,
  AdminProduct,
  AdminShop,
  ProductModerationStatus,
  ProductPublicationStatus,
  ShopVerificationStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Contenus — Administration Sana3ty",
};

const PAGE_SIZE = 10;

const PUBLICATION_STATUSES: readonly ProductPublicationStatus[] = [
  "ACTIVE",
  "PAUSED",
  "SOLD",
  "HIDDEN",
  "DELETED",
];
const MODERATION_STATUSES: readonly ProductModerationStatus[] = [
  "NORMAL",
  "REPORTED",
  "UNDER_REVIEW",
  "REJECTED",
];
const SHOP_VERIFICATION_STATUSES: readonly ShopVerificationStatus[] = [
  "UNVERIFIED",
  "PENDING",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
];

type ContentTab = "produits" | "boutiques";

function publicationVariant(status: ProductPublicationStatus) {
  if (status === "ACTIVE") return "inStock" as const;
  if (status === "PAUSED") return "lowStock" as const;
  if (status === "SOLD") return "sold" as const;
  if (status === "DELETED") return "outOfStock" as const;
  return "neutral" as const;
}

function moderationVariant(status: ProductModerationStatus) {
  if (status === "REPORTED") return "lowStock" as const;
  if (status === "UNDER_REVIEW") return "onOrder" as const;
  if (status === "REJECTED") return "outOfStock" as const;
  return "neutral" as const;
}

function shopVerificationVariant(status: ShopVerificationStatus) {
  if (status === "VERIFIED") return "verified" as const;
  if (status === "PENDING" || status === "UNVERIFIED") return "lowStock" as const;
  if (status === "REJECTED" || status === "SUSPENDED") return "outOfStock" as const;
  return "neutral" as const;
}

interface AdminContenusPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function AdminContenusPage({
  searchParams,
}: AdminContenusPageProps) {
  const context = await loadAdmin("/espace/admin/contenus");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session } = context;

  const raw = await searchParams;
  const type: ContentTab =
    readParam(raw, "type") === "boutiques" ? "boutiques" : "produits";
  const publicationStatus =
    type === "produits"
      ? readEnumParam(raw, "publicationStatus", PUBLICATION_STATUSES)
      : undefined;
  const moderationStatus =
    type === "produits"
      ? readEnumParam(raw, "moderationStatus", MODERATION_STATUSES)
      : undefined;
  const verificationStatus =
    type === "boutiques"
      ? readEnumParam(raw, "verificationStatus", SHOP_VERIFICATION_STATUSES)
      : undefined;
  const q = readParam(raw, "q")?.slice(0, 100);
  const page = readPageParam(raw);

  let products: AdminPageResponse<AdminProduct> | null = null;
  let shops: AdminPageResponse<AdminShop> | null = null;
  try {
    if (type === "produits") {
      products = await apiGet<AdminPageResponse<AdminProduct>>(
        "/api/admin/products",
        { publicationStatus, moderationStatus, q, page, size: PAGE_SIZE },
        session.token,
      );
    } else {
      shops = await apiGet<AdminPageResponse<AdminShop>>(
        "/api/admin/shops",
        { verificationStatus, q, page, size: PAGE_SIZE },
        session.token,
      );
    }
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      redirect(loginHref("/espace/admin/contenus"));
    }
    return (
      <EspaceLoadError message="Impossible de charger les contenus pour le moment. Réessayez plus tard." />
    );
  }

  const result = products ?? shops;
  const filters: FilterValues = {
    type,
    publicationStatus,
    moderationStatus,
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
        title="Contenus"
        description="Modérez les annonces produits et les boutiques : masquer, restaurer et mettre à jour les statuts de vérification."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/espace/admin/contenus?type=produits"
          className={tabClasses(type === "produits")}
          aria-current={type === "produits" ? "page" : undefined}
        >
          Annonces produits
        </Link>
        <Link
          href="/espace/admin/contenus?type=boutiques"
          className={tabClasses(type === "boutiques")}
          aria-current={type === "boutiques" ? "page" : undefined}
        >
          Boutiques
        </Link>
      </div>

      <form
        method="get"
        action="/espace/admin/contenus"
        className="grid gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
      >
        <input type="hidden" name="type" value={type} />
        {type === "produits" ? (
          <>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="admin-product-publication"
                className="text-secondary-body font-medium text-brand-black"
              >
                Publication
              </label>
              <select
                id="admin-product-publication"
                name="publicationStatus"
                defaultValue={publicationStatus ?? ""}
                className={FIELD_CONTROL_CLASSES}
              >
                <option value="">Toutes</option>
                {PUBLICATION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {PUBLICATION_STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="admin-product-moderation"
                className="text-secondary-body font-medium text-brand-black"
              >
                Modération
              </label>
              <select
                id="admin-product-moderation"
                name="moderationStatus"
                defaultValue={moderationStatus ?? ""}
                className={FIELD_CONTROL_CLASSES}
              >
                <option value="">Toutes</option>
                {MODERATION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {MODERATION_STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="admin-shop-verification"
              className="text-secondary-body font-medium text-brand-black"
            >
              Vérification boutique
            </label>
            <select
              id="admin-shop-verification"
              name="verificationStatus"
              defaultValue={verificationStatus ?? ""}
              className={FIELD_CONTROL_CLASSES}
            >
              <option value="">Toutes</option>
              {SHOP_VERIFICATION_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {SHOP_VERIFICATION_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="admin-content-q"
            className="text-secondary-body font-medium text-brand-black"
          >
            Recherche
          </label>
          <input
            id="admin-content-q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={q ?? ""}
            placeholder={
              type === "produits" ? "Produit, boutique, catégorie…" : "Boutique, ville…"
            }
            className={FIELD_CONTROL_CLASSES}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            Filtrer
          </Button>
          <Link
            href={`/espace/admin/contenus?type=${type}`}
            className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            Réinitialiser
          </Link>
        </div>
      </form>

      {!result || result.totalElements === 0 ? (
        <EmptyState
          title="Aucun contenu trouvé"
          description="Modifiez les filtres ou la recherche pour afficher des contenus."
        />
      ) : (
        <>
          <p className="text-secondary-body text-neutral-700">
            {result.totalElements} contenu(s) trouvé(s)
          </p>
          <ul className="space-y-4">
            {type === "produits"
              ? products!.content.map((product) => (
                  <li
                    key={product.id}
                    className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h2 className="text-h4 text-brand-primary">
                          {product.name}
                        </h2>
                        <p className="text-caption text-neutral-600">
                          {product.categoryName ?? "Catégorie inconnue"} ·{" "}
                          {product.shopName ?? "Boutique inconnue"} · Créée le{" "}
                          {formatDateTime(product.createdAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant={publicationVariant(product.publicationStatus)}
                        >
                          {PUBLICATION_STATUS_LABELS[product.publicationStatus]}
                        </Badge>
                        <Badge
                          variant={moderationVariant(product.moderationStatus)}
                        >
                          {MODERATION_STATUS_LABELS[product.moderationStatus]}
                        </Badge>
                        {product.sponsored && (
                          <Badge variant="sponsored">Sponsorisé</Badge>
                        )}
                      </div>
                    </div>
                    <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="font-medium text-brand-black">Prix</dt>
                        <dd>{formatPrice(product.price)}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">État</dt>
                        <dd>{CONDITION_LABELS[product.condition]}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">
                          Disponibilité
                        </dt>
                        <dd>{AVAILABILITY_LABELS[product.availabilityStatus]}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">
                          Vendeur
                        </dt>
                        <dd>
                          {product.sellerType
                            ? SELLER_TYPE_LABELS[product.sellerType]
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap items-end gap-4">
                      {product.publicationStatus === "HIDDEN" ? (
                        <AdminModerationForm
                          resource="products"
                          id={product.id}
                          action="restore"
                        />
                      ) : product.publicationStatus !== "DELETED" ? (
                        <AdminModerationForm
                          resource="products"
                          id={product.id}
                          action="hide"
                        />
                      ) : (
                        <p className="text-caption text-neutral-600">
                          Annonce supprimée par son vendeur : aucune action de
                          modération n’est possible.
                        </p>
                      )}
                      {product.publicationStatus === "ACTIVE" &&
                        (product.moderationStatus === "NORMAL" ||
                          product.moderationStatus === "REPORTED") && (
                          <Link
                            href={`/produits/${product.id}`}
                            className="inline-flex min-h-9 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
                          >
                            Voir la fiche publique →
                          </Link>
                        )}
                    </div>
                  </li>
                ))
              : shops!.content.map((shop) => (
                  <li
                    key={shop.id}
                    className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h2 className="text-h4 text-brand-primary">
                          {shop.tradeName}
                        </h2>
                        <p className="text-caption text-neutral-600">
                          {shop.city ?? "Ville non renseignée"} ·{" "}
                          {SELLER_TYPE_LABELS[shop.sellerType]} · Créée le{" "}
                          {formatDateTime(shop.createdAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant={shopVerificationVariant(shop.verificationStatus)}
                        >
                          {SHOP_VERIFICATION_STATUS_LABELS[shop.verificationStatus]}
                        </Badge>
                        <Badge variant={shop.verified ? "verified" : "neutral"}>
                          {shop.verified ? "Vérifiée" : "Non vérifiée"}
                        </Badge>
                      </div>
                    </div>
                    <dl className="grid gap-2 text-secondary-body text-neutral-700 sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-brand-black">
                          Propriétaire
                        </dt>
                        <dd>
                          {shop.ownerName ?? "—"}
                          {shop.ownerType === "ARTISAN"
                            ? " (artisan)"
                            : shop.ownerType === "CUSTOMER"
                              ? " (client)"
                              : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-brand-black">Fiche</dt>
                        <dd>
                          {shop.verificationStatus !== "SUSPENDED" ? (
                            <Link
                              href={`/boutiques/${shop.id}`}
                              className="font-medium text-brand-primary hover:underline"
                            >
                              Voir la fiche publique →
                            </Link>
                          ) : (
                            "Indisponible (boutique suspendue)"
                          )}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap items-end gap-4">
                      <AdminVerificationSelect
                        resource="shops"
                        id={shop.id}
                        initialValue={shop.verificationStatus}
                        label="Statut de vérification boutique"
                        options={SHOP_VERIFICATION_STATUSES.map((value) => ({
                          value,
                          label: SHOP_VERIFICATION_STATUS_LABELS[value],
                        }))}
                      />
                      {shop.verificationStatus === "SUSPENDED" ? (
                        <AdminModerationForm
                          resource="shops"
                          id={shop.id}
                          action="restore"
                        />
                      ) : (
                        <AdminModerationForm
                          resource="shops"
                          id={shop.id}
                          action="hide"
                        />
                      )}
                    </div>
                  </li>
                ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath="/espace/admin/contenus"
            params={filters}
          />
        </>
      )}
    </div>
  );
}
