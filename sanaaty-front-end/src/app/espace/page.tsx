import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  EspaceLoadError,
  EspacePageHeader,
} from "@/components/espace/EspaceUI";
import { Badge } from "@/components/ui/Badge";
import { apiGet, ApiError } from "@/lib/api";
import { getShopOrNull, loadEspace, loginHref } from "@/lib/espace";
import {
  ROLE_LABELS,
  SHOP_VERIFICATION_STATUS_LABELS,
  USER_STATUS_LABELS,
} from "@/lib/labels";
import type {
  AdminDashboard,
  Favorite,
  OwnedProduct,
  PageResponse,
  ServiceRequest,
  ShopPrivate,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Mon espace — Sana3ty",
};

const CARD_CLASSES =
  "flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm";
const LINK_CLASSES =
  "mt-auto inline-flex min-h-11 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary";

function settledValue<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function AdminStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
      <p className="text-h3 text-brand-black">{value}</p>
      <p className="text-caption text-neutral-600">{label}</p>
    </div>
  );
}

export default async function EspacePage() {
  const context = await loadEspace("/espace");
  if (!context.ok) {
    return <EspaceLoadError message={context.message} />;
  }
  const { session, profile } = context;
  const role = session.user.role;

  if (role === "ADMIN") {
    let dashboard: AdminDashboard;
    try {
      dashboard = await apiGet<AdminDashboard>(
        "/api/admin/dashboard",
        {},
        session.token,
      );
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        redirect(loginHref("/espace"));
      }
      return (
        <EspaceLoadError message="Impossible de charger les statistiques d’administration pour le moment. Réessayez plus tard." />
      );
    }

    return (
      <div className="space-y-6">
        <EspacePageHeader
          title={`Bonjour, ${session.user.firstName}`}
          description="Tableau de bord administrateur : suivez l’activité de la plateforme et accédez aux outils de gestion et de modération."
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Comptes clients</h2>
            <div className="grid grid-cols-3 gap-2">
              <AdminStat label="Total" value={dashboard.totalCustomers} />
              <AdminStat label="Actifs" value={dashboard.activeCustomers} />
              <AdminStat
                label="Suspendus"
                value={dashboard.suspendedCustomers}
              />
            </div>
            <Link
              href="/espace/admin/utilisateurs?type=clients"
              className={LINK_CLASSES}
            >
              Gérer les clients →
            </Link>
          </article>

          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Artisans</h2>
            <div className="grid grid-cols-3 gap-2">
              <AdminStat label="Total" value={dashboard.totalArtisans} />
              <AdminStat label="Actifs" value={dashboard.activeArtisans} />
              <AdminStat
                label="À vérifier"
                value={dashboard.pendingArtisans}
              />
            </div>
            <Link
              href="/espace/admin/utilisateurs?type=artisans"
              className={LINK_CLASSES}
            >
              Gérer les artisans →
            </Link>
          </article>

          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Boutiques</h2>
            <div className="grid grid-cols-2 gap-2">
              <AdminStat label="Total" value={dashboard.totalShops} />
              <AdminStat label="Vérifiées" value={dashboard.verifiedShops} />
              <AdminStat label="En attente" value={dashboard.pendingShops} />
              <AdminStat label="Suspendues" value={dashboard.suspendedShops} />
            </div>
            <Link
              href="/espace/admin/contenus?type=boutiques"
              className={LINK_CLASSES}
            >
              Gérer les boutiques →
            </Link>
          </article>

          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Annonces</h2>
            <div className="grid grid-cols-2 gap-2">
              <AdminStat label="Total" value={dashboard.totalProducts} />
              <AdminStat label="En ligne" value={dashboard.activeProducts} />
              <AdminStat label="Vendues" value={dashboard.soldProducts} />
              <AdminStat
                label="Signalées"
                value={dashboard.reportedProducts}
              />
              <AdminStat
                label="En vérification"
                value={dashboard.underReviewProducts}
              />
            </div>
            <Link
              href="/espace/admin/contenus?type=produits"
              className={LINK_CLASSES}
            >
              Gérer les annonces →
            </Link>
          </article>

          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Signalements</h2>
            <div className="grid grid-cols-3 gap-2">
              <AdminStat label="À traiter" value={dashboard.pendingReports} />
              <AdminStat label="Ouverts" value={dashboard.openReports} />
              <AdminStat
                label="En cours"
                value={dashboard.inReviewReports}
              />
            </div>
            <Link
              href="/espace/admin/signalements"
              className={LINK_CLASSES}
            >
              Traiter les signalements →
            </Link>
          </article>

          <article className={CARD_CLASSES}>
            <h2 className="text-h4 text-brand-primary">Administration</h2>
            <p className="text-caption text-neutral-600">
              Validez les campagnes sponsorisées, consultez le journal
              d’activité ou mettez à jour votre profil.
            </p>
            <div className="mt-auto flex flex-wrap gap-x-4">
              <Link
                href="/espace/admin/campagnes"
                className={LINK_CLASSES}
              >
                Campagnes →
              </Link>
              <Link href="/espace/admin/journal" className={LINK_CLASSES}>
                Journal →
              </Link>
              <Link href="/espace/profil" className={LINK_CLASSES}>
                Profil →
              </Link>
            </div>
          </article>
        </div>
      </div>
    );
  }

  const [favoritesResult, shopResult, productsResult, requestsResult] =
    await Promise.allSettled([
      apiGet<Favorite[]>("/api/favorites", {}, session.token),
      getShopOrNull(session.token),
      apiGet<OwnedProduct[]>("/api/products/me", {}, session.token),
      role === "CUSTOMER"
        ? apiGet<PageResponse<ServiceRequest>>(
            "/api/service-requests/me",
            { page: 0, size: 1 },
            session.token,
          )
        : Promise.resolve(null),
    ]);

  for (const result of [
    favoritesResult,
    shopResult,
    productsResult,
    requestsResult,
  ]) {
    if (
      result.status === "rejected" &&
      result.reason instanceof ApiError &&
      (result.reason.status === 401 || result.reason.status === 403)
    ) {
      redirect(loginHref("/espace"));
    }
  }

  const favoritesCount =
    favoritesResult.status === "fulfilled"
      ? favoritesResult.value.length
      : null;
  const shop: ShopPrivate | null = settledValue(shopResult);
  const shopError = shopResult.status === "rejected";
  const products = settledValue(productsResult);
  const requestsTotal =
    requestsResult.status === "fulfilled" && requestsResult.value
      ? requestsResult.value.totalElements
      : null;

  return (
    <div className="space-y-6">
      <EspacePageHeader
        title={`Bonjour, ${session.user.firstName}`}
        description={`Bienvenue dans votre espace ${ROLE_LABELS[role].toLowerCase()}. Retrouvez ici votre activité, vos favoris et vos outils de vente.`}
        actions={
          role === "ARTISAN" ? (
            <Link
              href={`/artisans/${session.user.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Ma fiche publique
            </Link>
          ) : (
            <Link
              href="/marketplace"
              className="inline-flex min-h-11 items-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Explorer le marketplace
            </Link>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">Mon profil</h2>
          <p className="text-secondary-body text-neutral-800">
            {profile.firstName} {profile.lastName}
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">
              Compte {USER_STATUS_LABELS[profile.status]?.toLowerCase() ?? profile.status}
            </Badge>
            <Badge variant={profile.emailVerified ? "verified" : "lowStock"}>
              {profile.emailVerified ? "E-mail vérifié" : "E-mail à vérifier"}
            </Badge>
            {role === "ARTISAN" && profile.verificationStatus && (
              <Badge
                variant={
                  profile.verificationStatus === "APPROVED"
                    ? "verified"
                    : "neutral"
                }
              >
                {profile.verificationStatus === "APPROVED"
                  ? "Artisan vérifié"
                  : profile.verificationStatus === "REJECTED"
                    ? "Vérification refusée"
                    : "Vérification en attente"}
              </Badge>
            )}
          </div>
          <Link href="/espace/profil" className={LINK_CLASSES}>
            Modifier mon profil →
          </Link>
        </article>

        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">Favoris</h2>
          <p className="text-h2 text-brand-black">
            {favoritesCount === null ? "—" : favoritesCount}
          </p>
          <p className="text-caption text-neutral-600">
            produits, boutiques et artisans enregistrés
          </p>
          <Link href="/espace/favoris" className={LINK_CLASSES}>
            Voir mes favoris →
          </Link>
        </article>

        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">
            {role === "ARTISAN" ? "Demandes reçues" : "Mes demandes"}
          </h2>
          {role === "CUSTOMER" ? (
            <p className="text-h2 text-brand-black">
              {requestsTotal === null ? "—" : requestsTotal}
            </p>
          ) : (
            <p className="text-caption text-neutral-600">
              Consultez les demandes de service reçues et acceptez, refusez ou
              clôturez-les.
            </p>
          )}
          <Link href="/espace/demandes" className={LINK_CLASSES}>
            {role === "ARTISAN"
              ? "Voir les demandes reçues →"
              : "Voir mes demandes →"}
          </Link>
        </article>

        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">Ma boutique</h2>
          {shopError ? (
            <p className="text-caption text-neutral-600">
              Information momentanément indisponible.
            </p>
          ) : shop ? (
            <>
              <p className="text-secondary-body font-medium text-brand-black">
                {shop.tradeName}
              </p>
              <div>
                <Badge
                  variant={
                    shop.verificationStatus === "VERIFIED"
                      ? "verified"
                      : shop.verificationStatus === "SUSPENDED" ||
                          shop.verificationStatus === "REJECTED"
                        ? "outOfStock"
                        : "neutral"
                  }
                >
                  {SHOP_VERIFICATION_STATUS_LABELS[shop.verificationStatus]}
                </Badge>
              </div>
            </>
          ) : (
            <p className="text-secondary-body text-neutral-700">
              Vous n’avez pas encore de profil boutique.
            </p>
          )}
          <Link href="/espace/boutique" className={LINK_CLASSES}>
            {shop ? "Gérer ma boutique →" : "Créer ma boutique →"}
          </Link>
        </article>

        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">Mes annonces</h2>
          <p className="text-h2 text-brand-black">
            {products === null ? "—" : products.length}
          </p>
          <p className="text-caption text-neutral-600">
            annonces publiées, en pause ou vendues
          </p>
          <div className="mt-auto flex flex-wrap gap-x-4">
            <Link href="/espace/annonces" className={LINK_CLASSES}>
              Gérer mes annonces →
            </Link>
            {shop && shop.verificationStatus !== "SUSPENDED" && (
              <Link
                href="/espace/annonces/nouvelle"
                className="inline-flex min-h-11 items-center text-sm font-medium text-brand-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                + Nouvelle annonce
              </Link>
            )}
          </div>
        </article>

        <article className={CARD_CLASSES}>
          <h2 className="text-h4 text-brand-primary">Mes campagnes</h2>
          <p className="text-caption text-neutral-600">
            {shop
              ? "Créez et suivez vos campagnes sponsorisées."
              : "Créez d’abord une boutique pour lancer des campagnes."}
          </p>
          <Link href="/espace/campagnes" className={LINK_CLASSES}>
            Gérer mes campagnes →
          </Link>
        </article>
      </div>
    </div>
  );
}
