import type {
  AdminAuditTargetType,
  CampaignStatus,
  CampaignTargetType,
  DayOfWeek,
  FavoriteTargetType,
  ProductAvailabilityStatus,
  ProductCatalogSort,
  ProductCondition,
  ProductModerationStatus,
  ProductPublicationStatus,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  SellerType,
  ServiceRequestStatus,
  ShopVerificationStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
} from "@/lib/types";

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  NEUF: "Neuf",
  OCCASION: "Occasion",
};

export const AVAILABILITY_LABELS: Record<ProductAvailabilityStatus, string> = {
  IN_STOCK: "En stock",
  LOW_STOCK: "Stock faible",
  ON_ORDER: "Sur commande",
  OUT_OF_STOCK: "Rupture",
};

export const SELLER_TYPE_LABELS: Record<SellerType, string> = {
  ARTISAN: "Artisan",
  BOUTIQUE: "Boutique",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: "Client",
  ARTISAN: "Artisan",
  ADMIN: "Administrateur",
};

export const SORT_OPTIONS: { value: ProductCatalogSort; label: string }[] = [
  { value: "RELEVANCE", label: "Pertinence" },
  { value: "NEWEST", label: "Plus récentes" },
  { value: "PRICE_ASC", label: "Prix croissant" },
  { value: "PRICE_DESC", label: "Prix décroissant" },
  { value: "NAME_ASC", label: "Nom (A → Z)" },
];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: "Lundi",
  TUESDAY: "Mardi",
  WEDNESDAY: "Mercredi",
  THURSDAY: "Jeudi",
  FRIDAY: "Vendredi",
  SATURDAY: "Samedi",
  SUNDAY: "Dimanche",
};

export const DAYS_OF_WEEK: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export const FAVORITE_TARGET_LABELS: Record<FavoriteTargetType, string> = {
  PRODUCT: "Produit",
  SHOP: "Boutique",
  ARTISAN: "Artisan",
};

export const REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  NEW: "Nouvelle",
  CONSULTED: "Consultée",
  ACCEPTED: "Acceptée",
  REFUSED: "Refusée",
  CLOSED: "Clôturée",
  CANCELLED: "Annulée",
};

export const PUBLICATION_STATUS_LABELS: Record<
  ProductPublicationStatus,
  string
> = {
  ACTIVE: "En ligne",
  PAUSED: "En pause",
  SOLD: "Vendue",
  HIDDEN: "Masquée",
  DELETED: "Supprimée",
};

export const MODERATION_STATUS_LABELS: Record<ProductModerationStatus, string> =
  {
    NORMAL: "Modération normale",
    REPORTED: "Signalée",
    UNDER_REVIEW: "En cours de vérification",
    REJECTED: "Rejetée par la modération",
  };

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: "Brouillon",
  PENDING_APPROVAL: "En attente de validation",
  ACTIVE: "Active",
  SUSPENDED: "Suspendue",
  ENDED: "Terminée",
};

export const CAMPAIGN_TARGET_LABELS: Record<CampaignTargetType, string> = {
  PRODUCT: "Produit",
  SHOP: "Boutique",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Actif",
  INACTIVE: "Désactivé",
  SUSPENDED: "Suspendu",
  BLOCKED: "Bloqué",
};

export const SHOP_VERIFICATION_STATUS_LABELS: Record<
  ShopVerificationStatus,
  string
> = {
  UNVERIFIED: "Non vérifiée",
  PENDING: "En attente de vérification",
  VERIFIED: "Vérifiée",
  REJECTED: "Vérification refusée",
  SUSPENDED: "Suspendue",
};

export const ARTISAN_VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  PENDING: "En attente de vérification",
  APPROVED: "Vérifié",
  REJECTED: "Vérification refusée",
};

export function formatPrice(value: number | string): string {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) {
    return `${value} DT`;
  }
  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} DT`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDistanceKm(distanceKm: number): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(distanceKm)} km`;
}

export function formatLocalDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return value;
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Tunis",
  }).format(date);
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: "Ouvert",
  IN_REVIEW: "En cours de traitement",
  RESOLVED: "Traité",
  REJECTED: "Rejeté",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  SCAM_OR_FRAUD: "Arnaque ou fraude",
  FAKE_PROFILE_OR_LISTING: "Faux profil ou fausse annonce",
  INAPPROPRIATE_CONTENT: "Contenu inapproprié",
  PROHIBITED_ITEM: "Article interdit",
  WRONG_INFORMATION: "Informations erronées",
  SPAM: "Spam",
  HARASSMENT: "Harcèlement",
  OTHER: "Autre",
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  PRODUCT: "Produit",
  SHOP: "Boutique",
  ARTISAN: "Artisan",
};

export const AUDIT_TARGET_LABELS: Record<AdminAuditTargetType, string> = {
  PRODUCT: "Produit",
  SHOP: "Boutique",
  ARTISAN: "Artisan",
  CUSTOMER: "Client",
  REPORT: "Signalement",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  PRODUCT_HIDDEN: "Produit masqué",
  PRODUCT_RESTORED: "Produit restauré",
  SHOP_HIDDEN: "Boutique masquée",
  SHOP_RESTORED: "Boutique restaurée",
  ARTISAN_HIDDEN: "Artisan masqué",
  ARTISAN_RESTORED: "Artisan restauré",
  REPORT_IN_REVIEW: "Signalement mis en cours",
  REPORT_RESOLVED: "Signalement traité",
  REPORT_REJECTED: "Signalement rejeté",
};
