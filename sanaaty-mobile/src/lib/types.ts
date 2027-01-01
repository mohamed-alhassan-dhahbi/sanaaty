export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
}

export type ProductCondition = 'NEUF' | 'OCCASION';

export type ProductAvailabilityStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'ON_ORDER'
  | 'OUT_OF_STOCK';

export type ProductPublicationStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'SOLD'
  | 'HIDDEN'
  | 'DELETED';

export type ProductCatalogSort =
  | 'RELEVANCE'
  | 'NEWEST'
  | 'PRICE_ASC'
  | 'PRICE_DESC'
  | 'NAME_ASC';

export type SellerType = 'ARTISAN' | 'BOUTIQUE';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ShopVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED';

export interface ProductImage {
  id: string;
  url: string;
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
}

export interface ProductSummary {
  id: string;
  shopId: string;
  categoryId: string;
  name: string;
  brand: string | null;
  description: string | null;
  price: number | string;
  condition: ProductCondition;
  publicationStatus: ProductPublicationStatus;
  availabilityStatus: ProductAvailabilityStatus;
  available: boolean;
  sponsored: boolean;
  images: ProductImage[];
  sellerType: SellerType;
  sellerName: string;
  city: string | null;
  sellerVerified: boolean;
  createdAt: string;
  distanceKm: number | null;
}

export interface ShopPublic {
  id: string;
  sellerType: SellerType;
  tradeName: string;
  description: string | null;
  publicAddress: string | null;
  city: string | null;
  verified: boolean;
  verificationStatus: ShopVerificationStatus;
  createdAt: string;
  distanceKm: number | null;
}

export interface ProductDetail {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  brand: string | null;
  description: string | null;
  price: number | string;
  condition: ProductCondition;
  publicationStatus: ProductPublicationStatus;
  availabilityStatus: ProductAvailabilityStatus;
  available: boolean;
  sponsored: boolean;
  images: ProductImage[];
  seller: ShopPublic;
  createdAt: string;
  distanceKm: number | null;
}

export interface ProductCategory {
  id: string;
  name: string;
  parentId: string | null;
  active: boolean;
}

export interface Trade {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: string;
}

export interface Specialty {
  id: string;
  tradeId: string;
  name: string;
  active: boolean;
}

export interface ArtisanService {
  id: string;
  name: string;
  description: string | null;
}

export interface ArtisanServiceArea {
  id: string;
  city: string;
  area: string;
}

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface ArtisanOpeningHour {
  id: string;
  dayOfWeek: DayOfWeek;
  opensAt: string;
  closesAt: string;
}

export interface ArtisanPublic {
  id: string;
  firstName: string;
  lastName: string;
  verificationStatus: VerificationStatus;
  description: string | null;
  experience: number | null;
  createdAt: string;
  trade: Trade | null;
  specialties: Specialty[];
  services: ArtisanService[];
  serviceAreas: ArtisanServiceArea[];
  openingHours: ArtisanOpeningHour[];
  distanceKm: number | null;
}

export type UserRole = 'CUSTOMER' | 'ARTISAN' | 'ADMIN';

export type AccountType = 'CUSTOMER' | 'ARTISAN';

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface AuthResponse {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  accessToken: string;
  refreshToken: string | null;
  tokenType: string;
}

export interface AuthOperationResponse {
  message: string;
}

export type ContactTargetType = 'ARTISAN' | 'SHOP' | 'PRODUCT';

export interface ContactResponse {
  targetType: ContactTargetType;
  targetId: string;
  phone: string | null;
  whatsappUrl: string | null;
}

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'BLOCKED';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  verificationStatus?: VerificationStatus;
  description?: string | null;
  experience?: number | null;
}

export type FavoriteTargetType = 'PRODUCT' | 'SHOP' | 'ARTISAN';

export interface Favorite {
  id: string;
  targetType: FavoriteTargetType;
  targetId: string;
  createdAt: string;
}

export type ServiceRequestStatus =
  | 'NEW'
  | 'CONSULTED'
  | 'ACCEPTED'
  | 'REFUSED'
  | 'CLOSED'
  | 'CANCELLED';

export interface ServiceRequest {
  id: string;
  artisanId: string;
  title: string | null;
  description: string;
  locationCity: string;
  locationArea: string;
  locationDirections: string | null;
  preferredStartDate: string | null;
  preferredEndDate: string | null;
  status: ServiceRequestStatus;
  createdAt: string;
}

export type NotificationType =
  | 'NEW_SERVICE_REQUEST'
  | 'SERVICE_REQUEST_STATUS_CHANGED'
  | 'ADMIN_NEW_ARTISAN'
  | 'ADMIN_NEW_REPORT'
  | 'ADMIN_NEW_CAMPAIGN';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceType: string | null;
  referenceId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: NotificationItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  unreadCount: number;
}
