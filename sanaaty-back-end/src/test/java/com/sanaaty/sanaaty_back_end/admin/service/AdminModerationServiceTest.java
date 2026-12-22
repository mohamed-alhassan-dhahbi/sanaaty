package com.sanaaty.sanaaty_back_end.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAuditLogPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ProductModerationResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.entity.AdminAuditLog;
import com.sanaaty.sanaaty_back_end.admin.enums.AdminAuditTargetType;
import com.sanaaty.sanaaty_back_end.admin.repository.AdminAuditLogRepository;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;
import com.sanaaty.sanaaty_back_end.reports.repository.ReportRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;

@ExtendWith(MockitoExtension.class)
class AdminModerationServiceTest {

    @Mock
    private AdminRepository adminRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ShopRepository shopRepository;

    @Mock
    private ArtisanRepository artisanRepository;

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private AdminAuditLogRepository auditLogRepository;

    @InjectMocks
    private AdminModerationService moderationService;

    @Test
    void hideAndRestoreProductKeepAvailabilityDistinctAndRecordAuditLogs() {
        Admin admin = activeAdmin();
        Product product = new Product();
        product.setId(UUID.randomUUID());
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.LOW_STOCK);
        product.setModerationStatus(ProductModerationStatus.REPORTED);

        when(adminRepository.findByPhone(admin.getPhone())).thenReturn(Optional.of(admin));
        when(productRepository.findByIdForUpdate(product.getId())).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

        ProductModerationResponse hidden = moderationService.hideProduct(
                adminAuth(admin), product.getId(), "Checking reported listing");
        assertEquals(ProductPublicationStatus.HIDDEN, hidden.publicationStatus());
        assertEquals(ProductAvailabilityStatus.LOW_STOCK, hidden.availabilityStatus());
        assertEquals(ProductModerationStatus.UNDER_REVIEW, hidden.moderationStatus());

        ProductModerationResponse restored = moderationService.restoreProduct(
                adminAuth(admin), product.getId(), "Verified legitimate");
        assertEquals(ProductPublicationStatus.ACTIVE, restored.publicationStatus());
        assertEquals(ProductAvailabilityStatus.LOW_STOCK, restored.availabilityStatus());
        assertEquals(ProductModerationStatus.NORMAL, restored.moderationStatus());

        ArgumentCaptor<AdminAuditLog> logCaptor = ArgumentCaptor.forClass(AdminAuditLog.class);
        verify(auditLogRepository, org.mockito.Mockito.times(2)).save(logCaptor.capture());
        assertEquals("PRODUCT_HIDDEN", logCaptor.getAllValues().get(0).getAction());
        assertEquals("PRODUCT_RESTORED", logCaptor.getAllValues().get(1).getAction());
    }

    @Test
    void hideDeletedProductAndRestoreActiveProductReturnConflict() {
        Admin admin = activeAdmin();
        Product deleted = new Product();
        deleted.setId(UUID.randomUUID());
        deleted.setPublicationStatus(ProductPublicationStatus.DELETED);

        Product active = new Product();
        active.setId(UUID.randomUUID());
        active.setPublicationStatus(ProductPublicationStatus.ACTIVE);

        when(adminRepository.findByPhone(admin.getPhone())).thenReturn(Optional.of(admin));
        when(productRepository.findByIdForUpdate(deleted.getId())).thenReturn(Optional.of(deleted));
        when(productRepository.findByIdForUpdate(active.getId())).thenReturn(Optional.of(active));

        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.hideProduct(adminAuth(admin), deleted.getId(), null))
                .getStatusCode());
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.restoreProduct(adminAuth(admin), active.getId(), null))
                .getStatusCode());
    }

    @Test
    void hideAndRestoreShopAndArtisanRecordAuditLogs() {
        Admin admin = activeAdmin();
        Shop shop = new Shop();
        shop.setId(UUID.randomUUID());
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        shop.setVerified(true);

        Artisan artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setStatus(UserStatus.ACTIVE);

        when(adminRepository.findByPhone(admin.getPhone())).thenReturn(Optional.of(admin));
        when(shopRepository.findById(shop.getId())).thenReturn(Optional.of(shop));
        when(shopRepository.save(any(Shop.class))).thenAnswer(i -> i.getArgument(0));
        when(artisanRepository.findById(artisan.getId())).thenReturn(Optional.of(artisan));
        when(artisanRepository.save(any(Artisan.class))).thenAnswer(i -> i.getArgument(0));

        ShopVerificationStatusResponse hiddenShop = moderationService.hideShop(adminAuth(admin), shop.getId(), "Abuse");
        assertEquals(ShopVerificationStatus.SUSPENDED, hiddenShop.verificationStatus());
        assertFalse(hiddenShop.verified());

        ShopVerificationStatusResponse restoredShop = moderationService.restoreShop(adminAuth(admin), shop.getId(), "Cleared");
        assertEquals(ShopVerificationStatus.PENDING, restoredShop.verificationStatus());
        assertFalse(restoredShop.verified());

        AdminAccountStatusResponse hiddenArtisan = moderationService.hideArtisan(adminAuth(admin), artisan.getId(), "Fraud check");
        assertEquals(UserStatus.SUSPENDED, hiddenArtisan.status());

        AdminAccountStatusResponse restoredArtisan = moderationService.restoreArtisan(adminAuth(admin), artisan.getId(), "Cleared");
        assertEquals(UserStatus.ACTIVE, restoredArtisan.status());

        verify(auditLogRepository, org.mockito.Mockito.times(4)).save(any(AdminAuditLog.class));
    }

    @Test
    void handleReportFollowsTransitionsStoresNoteAndAudits() {
        Admin admin = activeAdmin();
        Customer reporter = new Customer();
        reporter.setId(UUID.randomUUID());

        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setReporterCustomer(reporter);
        report.setTargetType(ReportTargetType.PRODUCT);
        report.setTargetId(UUID.randomUUID());
        report.setReason(ReportReason.SCAM_OR_FRAUD);
        report.setStatus(ReportStatus.OPEN);
        report.setCreatedAt(Instant.now());

        when(adminRepository.findByPhone(admin.getPhone())).thenReturn(Optional.of(admin));
        when(reportRepository.findByIdForUpdate(report.getId())).thenReturn(Optional.of(report));
        when(reportRepository.save(any(Report.class))).thenAnswer(i -> i.getArgument(0));

        AdminReportResponse inReview = moderationService.handleReport(
                adminAuth(admin), report.getId(), ReportStatus.IN_REVIEW, "  Investigating  ");
        assertEquals(ReportStatus.IN_REVIEW, inReview.status());
        assertEquals("Investigating", inReview.adminNote());
        assertEquals(admin.getId(), inReview.handledByAdminId());
        assertNotNull(inReview.updatedAt());

        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.handleReport(
                        adminAuth(admin), report.getId(), ReportStatus.IN_REVIEW, null))
                .getStatusCode());

        AdminReportResponse resolved = moderationService.handleReport(
                adminAuth(admin), report.getId(), ReportStatus.RESOLVED, "Listing removed");
        assertEquals(ReportStatus.RESOLVED, resolved.status());
        assertEquals("Listing removed", resolved.adminNote());

        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.handleReport(
                        adminAuth(admin), report.getId(), ReportStatus.REJECTED, null))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.handleReport(
                        adminAuth(admin), report.getId(), ReportStatus.OPEN, null))
                .getStatusCode());
    }

    @Test
    void inactiveAdminReturnsUnauthorized() {
        Admin admin = activeAdmin();
        admin.setStatus(UserStatus.SUSPENDED);
        when(adminRepository.findByPhone(admin.getPhone())).thenReturn(Optional.of(admin));

        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> moderationService.hideProduct(adminAuth(admin), UUID.randomUUID(), null))
                .getStatusCode());
    }

    @Test
    void listsReportsByStatusAndAuditLogsPaginated() {
        Admin admin = activeAdmin();
        Customer reporter = new Customer();
        reporter.setId(UUID.randomUUID());

        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setReporterCustomer(reporter);
        report.setTargetType(ReportTargetType.ARTISAN);
        report.setTargetId(UUID.randomUUID());
        report.setReason(ReportReason.SPAM);
        report.setStatus(ReportStatus.OPEN);
        report.setCreatedAt(Instant.now());

        AdminAuditLog log = new AdminAuditLog();
        log.setId(UUID.randomUUID());
        log.setAdmin(admin);
        log.setAction("PRODUCT_HIDDEN");
        log.setTargetType(AdminAuditTargetType.PRODUCT);
        log.setTargetId(UUID.randomUUID());
        log.setNote("Spam");
        log.setCreatedAt(Instant.now());

        when(reportRepository.findAllByStatusOrderByCreatedAtDesc(ReportStatus.OPEN, PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(report), PageRequest.of(0, 20), 1));
        when(auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(log), PageRequest.of(0, 20), 1));

        AdminReportPageResponse reports = moderationService.listReports(ReportStatus.OPEN, 0, 20);
        AdminAuditLogPageResponse logs = moderationService.listAuditLogs(0, 20);

        assertEquals(1, reports.totalElements());
        assertEquals("CUSTOMER", reports.content().get(0).reporterType());
        assertEquals(1, logs.totalElements());
        assertEquals("PRODUCT_HIDDEN", logs.content().get(0).action());
    }

    private Admin activeAdmin() {
        Admin admin = new Admin();
        admin.setId(UUID.randomUUID());
        admin.setPhone("+21699000111");
        admin.setStatus(UserStatus.ACTIVE);
        return admin;
    }

    private Authentication adminAuth(Admin admin) {
        return new UsernamePasswordAuthenticationToken(
                admin.getPhone(), "n/a", List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
    }
}
