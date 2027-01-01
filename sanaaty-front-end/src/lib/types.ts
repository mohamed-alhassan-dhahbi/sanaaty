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

export type ProductCondition = "NEUF" | "OCCASION";

export type ProductAvailabilityStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "ON_ORDER"
  | "OUT_OF_STOCK";

export type ProductPublicationStatus =
  | "ACTIVE"
  | "PAUSED"
  | "SOLD"
  | "HIDDEN"
  | "DELETED";

export type ProductCatalogSort =
  | "RELEVANCE"
  | "NEWEST"
  | "PRICE_ASC"
  | "PRICE_DESC"
  | "NAME_ASC";

export type SellerType = "ARTISAN" | "BOUTIQUE";

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

export type ShopVerificationStatus =
  | "UNVERIFIED"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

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
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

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

export type UserRole = "CUSTOMER" | "ARTISAN" | "ADMIN";

export type AccountType = UserRole;

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export type ContactTargetType = "ARTISAN" | "SHOP" | "PRODUCT";

export interface ContactResponse {
  targetType: ContactTargetType;
  targetId: string;
  phone: string | null;
  whatsappUrl: string | null;
}

export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "BLOCKED";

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

export type FavoriteTargetType = "PRODUCT" | "SHOP" | "ARTISAN";

export interface Favorite {
  id: string;
  targetType: FavoriteTargetType;
  targetId: string;
  createdAt: string;
}

export type ServiceRequestStatus =
  | "NEW"
  | "CONSULTED"
  | "ACCEPTED"
  | "REFUSED"
  | "CLOSED"
  | "CANCELLED";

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

export interface ArtisanProfile {
  artisanId: string;
  trade: Trade | null;
  specialties: Specialty[];
  services: ArtisanService[];
  serviceAreas: ArtisanServiceArea[];
  openingHours: ArtisanOpeningHour[];
  verificationStatus: VerificationStatus;
  latitude: number | null;
  longitude: number | null;
}

export type ProductModerationStatus =
  | "NORMAL"
  | "REPORTED"
  | "UNDER_REVIEW"
  | "REJECTED";

export interface OwnedProduct {
  id: string;
  shopId: string | null;
  categoryId: string;
  name: string;
  brand: string | null;
  description: string | null;
  price: number | string;
  condition: ProductCondition;
  publicationStatus: ProductPublicationStatus;
  availabilityStatus: ProductAvailabilityStatus;
  moderationStatus: ProductModerationStatus;
  images: ProductImage[];
  createdAt: string;
}

export interface ShopPrivate {
  id: string;
  ownerCustomerId: string | null;
  ownerArtisanId: string | null;
  sellerType: SellerType;
  tradeName: string;
  description: string | null;
  address: string | null;
  publicAddress: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  verified: boolean;
  verificationStatus: ShopVerificationStatus;
  createdAt: string;
}

export type CampaignTargetType = "PRODUCT" | "SHOP";

export type CampaignStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "SUSPENDED"
  | "ENDED";

export interface Campaign {
  id: string;
  shopId: string;
  targetType: CampaignTargetType;
  productId: string | null;
  title: string;
  budgetDt: number | string;
  startsAt: string;
  endsAt: string;
  status: CampaignStatus;
  sponsoredLabel: string;
  impressionCount: number;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface AdminDashboard {
  totalCustomers: number;
  activeCustomers: number;
  suspendedCustomers: number;
  totalArtisans: number;
  activeArtisans: number;
  suspendedArtisans: number;
  pendingArtisans: number;
  totalShops: number;
  pendingShops: number;
  verifiedShops: number;
  suspendedShops: number;
  totalProducts: number;
  activeProducts: number;
  soldProducts: number;
  reportedProducts: number;
  underReviewProducts: number;
  openReports: number;
  inReviewReports: number;
  pendingReports: number;
}

export interface AdminCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  emailVerified: boolean;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminArtisan {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  emailVerified: boolean;
  status: UserStatus;
  verificationStatus: VerificationStatus;
  tradeId: string | null;
  tradeName: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminShop {
  id: string;
  tradeName: string;
  city: string | null;
  sellerType: SellerType;
  verified: boolean;
  verificationStatus: ShopVerificationStatus;
  ownerType: "CUSTOMER" | "ARTISAN" | null;
  ownerId: string | null;
  ownerName: string | null;
  createdAt: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  price: number | string;
  condition: ProductCondition;
  categoryId: string | null;
  categoryName: string | null;
  shopId: string | null;
  shopName: string | null;
  sellerType: SellerType | null;
  publicationStatus: ProductPublicationStatus;
  availabilityStatus: ProductAvailabilityStatus;
  moderationStatus: ProductModerationStatus;
  sponsored: boolean;
  createdAt: string;
}

export type ReportStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED";

export type ReportReason =
  | "SCAM_OR_FRAUD"
  | "FAKE_PROFILE_OR_LISTING"
  | "INAPPROPRIATE_CONTENT"
  | "PROHIBITED_ITEM"
  | "WRONG_INFORMATION"
  | "SPAM"
  | "HARASSMENT"
  | "OTHER";

export type ReportTargetType = "PRODUCT" | "SHOP" | "ARTISAN";

export interface AdminReport {
  id: string;
  reporterType: "CUSTOMER" | "ARTISAN";
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  adminNote: string | null;
  handledByAdminId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export type AdminAuditTargetType =
  | "PRODUCT"
  | "SHOP"
  | "ARTISAN"
  | "CUSTOMER"
  | "REPORT";

export interface AdminAuditLog {
  id: string;
  adminId: string;
  action: string;
  targetType: AdminAuditTargetType;
  targetId: string;
  note: string | null;
  createdAt: string;
}

export type NotificationType =
  | "NEW_SERVICE_REQUEST"
  | "SERVICE_REQUEST_STATUS_CHANGED"
  | "ADMIN_NEW_ARTISAN"
  | "ADMIN_NEW_REPORT"
  | "ADMIN_NEW_CAMPAIGN";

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
