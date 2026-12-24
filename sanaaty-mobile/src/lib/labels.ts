import type {
  DayOfWeek,
  FavoriteTargetType,
  ProductAvailabilityStatus,
  ProductCatalogSort,
  ProductCondition,
  ProductPublicationStatus,
  SellerType,
  ServiceRequestStatus,
  ShopVerificationStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
} from '@/lib/types';

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  NEUF: 'Neuf',
  OCCASION: 'Occasion',
};

export const AVAILABILITY_LABELS: Record<ProductAvailabilityStatus, string> = {
  IN_STOCK: 'En stock',
  LOW_STOCK: 'Stock faible',
  ON_ORDER: 'Sur commande',
  OUT_OF_STOCK: 'Rupture',
};

export const SELLER_TYPE_LABELS: Record<SellerType, string> = {
  ARTISAN: 'Artisan',
  BOUTIQUE: 'Boutique',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: 'Client',
  ARTISAN: 'Artisan',
  ADMIN: 'Administrateur',
};

export const SORT_OPTIONS: { value: ProductCatalogSort; label: string }[] = [
  { value: 'RELEVANCE', label: 'Pertinence' },
  { value: 'NEWEST', label: 'Plus récentes' },
  { value: 'PRICE_ASC', label: 'Prix croissant' },
  { value: 'PRICE_DESC', label: 'Prix décroissant' },
  { value: 'NAME_ASC', label: 'Nom (A → Z)' },
];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Lundi',
  TUESDAY: 'Mardi',
  WEDNESDAY: 'Mercredi',
  THURSDAY: 'Jeudi',
  FRIDAY: 'Vendredi',
  SATURDAY: 'Samedi',
  SUNDAY: 'Dimanche',
};

export const FAVORITE_TARGET_LABELS: Record<FavoriteTargetType, string> = {
  PRODUCT: 'Produit',
  SHOP: 'Boutique',
  ARTISAN: 'Artisan',
};

export const REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  NEW: 'Nouvelle',
  CONSULTED: 'Consultée',
  ACCEPTED: 'Acceptée',
  REFUSED: 'Refusée',
  CLOSED: 'Clôturée',
  CANCELLED: 'Annulée',
};

export const PUBLICATION_STATUS_LABELS: Record<ProductPublicationStatus, string> = {
  ACTIVE: 'En ligne',
  PAUSED: 'En pause',
  SOLD: 'Vendue',
  HIDDEN: 'Masquée',
  DELETED: 'Supprimée',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Désactivé',
  SUSPENDED: 'Suspendu',
  BLOCKED: 'Bloqué',
};

export const SHOP_VERIFICATION_STATUS_LABELS: Record<ShopVerificationStatus, string> = {
  UNVERIFIED: 'Non vérifiée',
  PENDING: 'En attente de vérification',
  VERIFIED: 'Vérifiée',
  REJECTED: 'Vérification refusée',
  SUSPENDED: 'Suspendue',
};

export const ARTISAN_VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  PENDING: 'En attente de vérification',
  APPROVED: 'Vérifié',
  REJECTED: 'Vérification refusée',
};

export function formatPrice(value: number | string): string {
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) {
    return `${value} DT`;
  }
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} DT`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDistanceKm(distanceKm: number): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(distanceKm)} km`;
}

export function formatLocalDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return value;
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Africa/Tunis',
  }).format(date);
}
