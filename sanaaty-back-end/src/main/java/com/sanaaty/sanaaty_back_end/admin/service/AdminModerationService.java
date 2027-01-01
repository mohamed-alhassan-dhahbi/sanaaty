package com.sanaaty.sanaaty_back_end.admin.service;

import java.time.Instant;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAuditLogPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAuditLogResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ProductModerationResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.entity.AdminAuditLog;
import com.sanaaty.sanaaty_back_end.admin.enums.AdminAuditTargetType;
import com.sanaaty.sanaaty_back_end.admin.repository.AdminAuditLogRepository;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.repository.ReportRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;

@Service
public class AdminModerationService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    private final AdminRepository adminRepository;
    private final ProductRepository productRepository;
    private final ShopRepository shopRepository;
    private final ArtisanRepository artisanRepository;
    private final ReportRepository reportRepository;
    private final AdminAuditLogRepository auditLogRepository;

    public AdminModerationService(
            AdminRepository adminRepository,
            ProductRepository productRepository,
            ShopRepository shopRepository,
            ArtisanRepository artisanRepository,
            ReportRepository reportRepository,
            AdminAuditLogRepository auditLogRepository) {
        this.adminRepository = adminRepository;
        this.productRepository = productRepository;
        this.shopRepository = shopRepository;
        this.artisanRepository = artisanRepository;
        this.reportRepository = reportRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public ProductModerationResponse hideProduct(Authentication authentication, UUID productId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> notFound("Product not found."));
        if (product.getPublicationStatus() == ProductPublicationStatus.DELETED) {
            throw conflict("Deleted products cannot be hidden.");
        }

        product.setPublicationStatus(ProductPublicationStatus.HIDDEN);
        if (product.getModerationStatus() == ProductModerationStatus.NORMAL
                || product.getModerationStatus() == ProductModerationStatus.REPORTED) {
            product.setModerationStatus(ProductModerationStatus.UNDER_REVIEW);
        }
        Product saved = productRepository.save(product);
        recordAudit(admin, "PRODUCT_HIDDEN", AdminAuditTargetType.PRODUCT, saved.getId(), note);
        return toProductResponse(saved);
    }

    @Transactional
    public ProductModerationResponse restoreProduct(Authentication authentication, UUID productId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> notFound("Product not found."));
        if (product.getPublicationStatus() != ProductPublicationStatus.HIDDEN) {
            throw conflict("Only hidden products can be restored.");
        }

        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        Product saved = productRepository.save(product);
        recordAudit(admin, "PRODUCT_RESTORED", AdminAuditTargetType.PRODUCT, saved.getId(), note);
        return toProductResponse(saved);
    }

    @Transactional
    public ShopVerificationStatusResponse hideShop(Authentication authentication, UUID shopId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> notFound("Shop profile not found."));
        shop.setVerificationStatus(ShopVerificationStatus.SUSPENDED);
        shop.setVerified(false);
        Shop saved = shopRepository.save(shop);
        recordAudit(admin, "SHOP_HIDDEN", AdminAuditTargetType.SHOP, saved.getId(), note);
        return new ShopVerificationStatusResponse(saved.getId(), saved.isVerified(), saved.getVerificationStatus());
    }

    @Transactional
    public ShopVerificationStatusResponse restoreShop(Authentication authentication, UUID shopId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> notFound("Shop profile not found."));
        if (shop.getVerificationStatus() != ShopVerificationStatus.SUSPENDED) {
            throw conflict("Only suspended shops can be restored.");
        }
        shop.setVerificationStatus(ShopVerificationStatus.PENDING);
        shop.setVerified(false);
        Shop saved = shopRepository.save(shop);
        recordAudit(admin, "SHOP_RESTORED", AdminAuditTargetType.SHOP, saved.getId(), note);
        return new ShopVerificationStatusResponse(saved.getId(), saved.isVerified(), saved.getVerificationStatus());
    }

    @Transactional
    public AdminAccountStatusResponse hideArtisan(Authentication authentication, UUID artisanId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> notFound("Artisan account not found."));
        artisan.setStatus(UserStatus.SUSPENDED);
        Artisan saved = artisanRepository.save(artisan);
        recordAudit(admin, "ARTISAN_HIDDEN", AdminAuditTargetType.ARTISAN, saved.getId(), note);
        return new AdminAccountStatusResponse("ARTISAN", saved.getId(), saved.getStatus());
    }

    @Transactional
    public AdminAccountStatusResponse restoreArtisan(Authentication authentication, UUID artisanId, String note) {
        Admin admin = requireActiveAdmin(authentication);
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> notFound("Artisan account not found."));
        if (artisan.getStatus() != UserStatus.SUSPENDED) {
            throw conflict("Only suspended artisans can be restored.");
        }
        artisan.setStatus(UserStatus.ACTIVE);
        Artisan saved = artisanRepository.save(artisan);
        recordAudit(admin, "ARTISAN_RESTORED", AdminAuditTargetType.ARTISAN, saved.getId(), note);
        return new AdminAccountStatusResponse("ARTISAN", saved.getId(), saved.getStatus());
    }

    @Transactional(readOnly = true)
    public AdminReportPageResponse listReports(ReportStatus status, int page, int size) {
        validatePagination(page, size);
        PageRequest pageable = PageRequest.of(page, size);
        Page<AdminReportResponse> results = (status == null
                ? reportRepository.findAllByOrderByCreatedAtDesc(pageable)
                : reportRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable))
                .map(AdminReportResponse::from);
        return AdminReportPageResponse.from(results);
    }

    @Transactional
    public AdminReportResponse handleReport(
            Authentication authentication,
            UUID reportId,
            ReportStatus targetStatus,
            String adminNote) {
        Admin admin = requireActiveAdmin(authentication);
        if (targetStatus == ReportStatus.OPEN) {
            throw badRequest("Reports cannot be moved back to OPEN.");
        }

        Report report = reportRepository.findByIdForUpdate(reportId)
                .orElseThrow(() -> notFound("Report not found."));
        validateReportTransition(report.getStatus(), targetStatus);

        String normalizedNote = normalizeNote(adminNote);
        report.setStatus(targetStatus);
        report.setAdminNote(normalizedNote);
        report.setHandledByAdmin(admin);
        report.setUpdatedAt(Instant.now());
        Report saved = reportRepository.save(report);

        recordAudit(admin, "REPORT_" + targetStatus.name(), AdminAuditTargetType.REPORT, saved.getId(), normalizedNote);
        return AdminReportResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public AdminAuditLogPageResponse listAuditLogs(int page, int size) {
        validatePagination(page, size);
        Page<AdminAuditLogResponse> results = auditLogRepository
                .findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(AdminAuditLogResponse::from);
        return AdminAuditLogPageResponse.from(results);
    }

    private void validateReportTransition(ReportStatus current, ReportStatus next) {
        if (current == ReportStatus.RESOLVED || current == ReportStatus.REJECTED) {
            throw conflict("Terminal report statuses cannot be changed.");
        }
        if (current == ReportStatus.IN_REVIEW && next == ReportStatus.IN_REVIEW) {
            throw conflict("Report is already in review.");
        }
    }

    private void recordAudit(
            Admin admin,
            String action,
            AdminAuditTargetType targetType,
            UUID targetId,
            String note) {
        AdminAuditLog log = new AdminAuditLog();
        log.setAdmin(admin);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setNote(normalizeNote(note));
        auditLogRepository.save(log);
    }

    private Admin requireActiveAdmin(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        Admin admin = adminRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (admin.getStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return admin;
    }

    private ProductModerationResponse toProductResponse(Product product) {
        return new ProductModerationResponse(
                product.getId(),
                product.getPublicationStatus(),
                product.getAvailabilityStatus(),
                product.getModerationStatus());
    }

    private String normalizeNote(String note) {
        return note == null || note.isBlank() ? null : note.trim();
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw badRequest("page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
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
}
