package com.sanaaty.sanaaty_back_end.reports.service;

import java.util.Set;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.notifications.enums.NotificationType;
import com.sanaaty.sanaaty_back_end.notifications.service.NotificationService;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.reports.dto.request.CreateReportRequest;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportPageResponse;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportResponse;
import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;
import com.sanaaty.sanaaty_back_end.reports.repository.ReportRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class ReportService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_DETAILS_LENGTH = 1000;
    private static final Set<ReportStatus> ACTIVE_REPORT_STATUSES =
            Set.of(ReportStatus.OPEN, ReportStatus.IN_REVIEW);

    private final ReportRepository reportRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;
    private final ProductCatalogService productCatalogService;
    private final NotificationService notificationService;

    public ReportService(
            ReportRepository reportRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            ShopRepository shopRepository,
            ProductRepository productRepository,
            ProductCatalogService productCatalogService,
            NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.shopRepository = shopRepository;
        this.productRepository = productRepository;
        this.productCatalogService = productCatalogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ReportResponse createReport(Authentication authentication, CreateReportRequest request) {
        ReportOwner owner = findActiveOwner(authentication);
        String normalizedDetails = validateAndNormalizeDetails(request.reason(), request.details());

        Product productToFlag = validateTargetAndOwnership(owner, request.targetType(), request.targetId());
        if (hasActiveReport(owner, request.targetType(), request.targetId())) {
            throw conflict("An active report already exists for this target.");
        }

        Report report = new Report();
        report.setReporterCustomer(owner.customer());
        report.setReporterArtisan(owner.artisan());
        report.setTargetType(request.targetType());
        report.setTargetId(request.targetId());
        report.setReason(request.reason());
        report.setDetails(normalizedDetails);
        report.setStatus(ReportStatus.OPEN);

        Report saved;
        try {
            saved = reportRepository.saveAndFlush(report);
        } catch (DataIntegrityViolationException exception) {
            throw conflict("An active report already exists for this target.");
        }

        // AC-10: reporting never deletes, hides or suspends a listing automatically.
        // Only a NORMAL product is flagged as REPORTED while staying publicly visible.
        if (productToFlag != null && productToFlag.getModerationStatus() == ProductModerationStatus.NORMAL) {
            productToFlag.setModerationStatus(ProductModerationStatus.REPORTED);
            productRepository.save(productToFlag);
        }

        notificationService.notifyAllAdmins(
                NotificationType.ADMIN_NEW_REPORT,
                "Nouveau signalement",
                "Un nouveau signalement (" + request.targetType() + " — " + request.reason() + ") a été soumis.",
                "REPORT",
                saved.getId());

        return ReportResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public ReportPageResponse getMyReports(Authentication authentication, int page, int size) {
        validatePagination(page, size);
        ReportOwner owner = findActiveOwner(authentication);
        PageRequest pageable = PageRequest.of(page, size);
        Page<ReportResponse> results = (owner.customer() != null
                ? reportRepository.findAllByReporterCustomer_IdOrderByCreatedAtDesc(
                        owner.customer().getId(), pageable)
                : reportRepository.findAllByReporterArtisan_IdOrderByCreatedAtDesc(
                        owner.artisan().getId(), pageable))
                .map(ReportResponse::from);
        return ReportPageResponse.from(results);
    }

    private Product validateTargetAndOwnership(
            ReportOwner owner,
            ReportTargetType targetType,
            UUID targetId) {
        return switch (targetType) {
            case ARTISAN -> {
                Artisan target = artisanRepository.findById(targetId)
                        .filter(candidate -> candidate.getStatus() == UserStatus.ACTIVE)
                        .orElseThrow(() -> notFound("Artisan profile not found."));
                if (owner.artisan() != null && owner.artisan().getId().equals(target.getId())) {
                    throw badRequest("You cannot report your own artisan profile.");
                }
                yield null;
            }
            case SHOP -> {
                Shop target = shopRepository.findById(targetId)
                        .filter(this::isShopPublic)
                        .orElseThrow(() -> notFound("Shop profile not found."));
                if (isShopOwnedBy(target, owner)) {
                    throw badRequest("You cannot report your own shop.");
                }
                yield null;
            }
            case PRODUCT -> {
                productCatalogService.getProductDetails(targetId);
                Product product = productRepository.findById(targetId)
                        .orElseThrow(() -> notFound("Product not found."));
                if (isProductOwnedBy(product, owner)) {
                    throw badRequest("You cannot report your own product.");
                }
                yield product;
            }
        };
    }

    private boolean isShopPublic(Shop shop) {
        if (shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            return false;
        }
        Customer ownerCustomer = shop.getOwnerCustomer();
        if (ownerCustomer != null) {
            return ownerCustomer.getStatus() == UserStatus.ACTIVE;
        }
        Artisan ownerArtisan = shop.getOwnerArtisan();
        return ownerArtisan != null && ownerArtisan.getStatus() == UserStatus.ACTIVE;
    }

    private boolean isShopOwnedBy(Shop shop, ReportOwner owner) {
        if (owner.customer() != null && shop.getOwnerCustomer() != null) {
            return owner.customer().getId().equals(shop.getOwnerCustomer().getId());
        }
        if (owner.artisan() != null && shop.getOwnerArtisan() != null) {
            return owner.artisan().getId().equals(shop.getOwnerArtisan().getId());
        }
        return false;
    }

    private boolean isProductOwnedBy(Product product, ReportOwner owner) {
        if (owner.customer() != null && product.getSellerCustomer() != null
                && owner.customer().getId().equals(product.getSellerCustomer().getId())) {
            return true;
        }
        if (owner.artisan() != null && product.getSellerArtisan() != null
                && owner.artisan().getId().equals(product.getSellerArtisan().getId())) {
            return true;
        }
        return product.getShop() != null && isShopOwnedBy(product.getShop(), owner);
    }

    private boolean hasActiveReport(ReportOwner owner, ReportTargetType targetType, UUID targetId) {
        if (owner.customer() != null) {
            return reportRepository.existsByReporterCustomer_IdAndTargetTypeAndTargetIdAndStatusIn(
                    owner.customer().getId(), targetType, targetId, ACTIVE_REPORT_STATUSES);
        }
        return reportRepository.existsByReporterArtisan_IdAndTargetTypeAndTargetIdAndStatusIn(
                owner.artisan().getId(), targetType, targetId, ACTIVE_REPORT_STATUSES);
    }

    private String validateAndNormalizeDetails(ReportReason reason, String details) {
        String normalized = details == null || details.isBlank() ? null : details.trim();
        if (normalized != null && normalized.length() > MAX_DETAILS_LENGTH) {
            throw badRequest("details must not exceed " + MAX_DETAILS_LENGTH + " characters.");
        }
        if (reason == ReportReason.OTHER && normalized == null) {
            throw badRequest("details is required when reason is OTHER.");
        }
        return normalized;
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw badRequest("page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
    }

    private ReportOwner findActiveOwner(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        boolean artisanRole = hasAuthority(authentication, "ROLE_ARTISAN");
        boolean customerRole = hasAuthority(authentication, "ROLE_CUSTOMER");

        if (artisanRole) {
            Artisan artisan = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (artisan.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return new ReportOwner(null, artisan);
        }
        if (customerRole) {
            Customer customer = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (customer.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return new ReportOwner(customer, null);
        }
        throw new AccessDeniedException("Only customers and artisans may submit reports.");
    }

    private boolean hasAuthority(Authentication authentication, String authority) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority::equals);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private record ReportOwner(Customer customer, Artisan artisan) {
    }
}
