package com.sanaaty.sanaaty_back_end.reports.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anySet;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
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
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private ArtisanRepository artisanRepository;

    @Mock
    private ShopRepository shopRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductCatalogService productCatalogService;

    @InjectMocks
    private ReportService reportService;

    @Test
    void customerReportingNormalProductFlagsModerationWithoutHidingOrDeleting() {
        Customer caller = activeCustomer("+21620111222");
        Customer seller = activeCustomer("+21620999888");
        Product product = activeProduct(UUID.randomUUID(), seller, ProductModerationStatus.NORMAL);

        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(productCatalogService.getProductDetails(product.getId())).thenReturn(productDetail(product));
        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));
        when(reportRepository.existsByReporterCustomer_IdAndTargetTypeAndTargetIdAndStatusIn(
                eq(caller.getId()), eq(ReportTargetType.PRODUCT), eq(product.getId()), anySet()))
                .thenReturn(false);
        when(reportRepository.saveAndFlush(any(Report.class))).thenAnswer(invocation -> {
            Report report = invocation.getArgument(0);
            report.setId(UUID.randomUUID());
            report.setCreatedAt(Instant.now());
            return report;
        });

        ReportResponse response = reportService.createReport(
                auth(caller.getPhone(), "ROLE_CUSTOMER"),
                new CreateReportRequest(
                        ReportTargetType.PRODUCT, product.getId(), ReportReason.SCAM_OR_FRAUD, "Suspicious price"));

        assertEquals(ReportStatus.OPEN, response.status());
        assertEquals(ReportReason.SCAM_OR_FRAUD, response.reason());
        assertEquals("Suspicious price", response.details());
        assertEquals(ProductModerationStatus.REPORTED, product.getModerationStatus());
        assertEquals(ProductPublicationStatus.ACTIVE, product.getPublicationStatus());
        assertEquals(ProductAvailabilityStatus.IN_STOCK, product.getAvailabilityStatus());
        verify(productRepository).save(product);
    }

    @Test
    void reportingAlreadyUnderReviewProductKeepsExistingModerationStatus() {
        Customer caller = activeCustomer("+21620111222");
        Customer seller = activeCustomer("+21620999888");
        Product product = activeProduct(UUID.randomUUID(), seller, ProductModerationStatus.UNDER_REVIEW);

        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(productCatalogService.getProductDetails(product.getId())).thenReturn(productDetail(product));
        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));
        when(reportRepository.saveAndFlush(any(Report.class))).thenAnswer(invocation -> {
            Report report = invocation.getArgument(0);
            report.setId(UUID.randomUUID());
            return report;
        });

        reportService.createReport(
                auth(caller.getPhone(), "ROLE_CUSTOMER"),
                new CreateReportRequest(ReportTargetType.PRODUCT, product.getId(), ReportReason.SPAM, null));

        assertEquals(ProductModerationStatus.UNDER_REVIEW, product.getModerationStatus());
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void otherReasonRequiresNonBlankDetails() {
        Customer caller = activeCustomer("+21620111222");
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(caller.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, UUID.randomUUID(), ReportReason.OTHER, "   ")));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verify(reportRepository, never()).saveAndFlush(any(Report.class));
    }

    @Test
    void artisanCanReportShopWithOtherReasonAndDetails() {
        Artisan caller = activeArtisan(UUID.randomUUID(), "+21620111222");
        Customer owner = activeCustomer("+21620999888");
        Shop shop = publicShop(UUID.randomUUID(), owner);

        when(artisanRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(shopRepository.findById(shop.getId())).thenReturn(Optional.of(shop));
        when(reportRepository.saveAndFlush(any(Report.class))).thenAnswer(invocation -> {
            Report report = invocation.getArgument(0);
            report.setId(UUID.randomUUID());
            return report;
        });

        ReportResponse response = reportService.createReport(
                auth(caller.getPhone(), "ROLE_ARTISAN"),
                new CreateReportRequest(
                        ReportTargetType.SHOP, shop.getId(), ReportReason.OTHER, "  Misleading location  "));

        assertEquals(ReportStatus.OPEN, response.status());
        assertEquals("Misleading location", response.details());
        assertEquals(ShopVerificationStatus.VERIFIED, shop.getVerificationStatus());
    }

    @Test
    void cannotReportOwnArtisanProfileOrOwnShopOrOwnProduct() {
        Artisan artisan = activeArtisan(UUID.randomUUID(), "+21620111222");
        Customer customer = activeCustomer("+21620333444");
        Shop ownShop = publicShop(UUID.randomUUID(), customer);
        Product ownProduct = activeProduct(UUID.randomUUID(), customer, ProductModerationStatus.NORMAL);

        when(artisanRepository.findByPhone(artisan.getPhone())).thenReturn(Optional.of(artisan));
        when(artisanRepository.findById(artisan.getId())).thenReturn(Optional.of(artisan));
        when(customerRepository.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
        when(shopRepository.findById(ownShop.getId())).thenReturn(Optional.of(ownShop));
        when(productCatalogService.getProductDetails(ownProduct.getId())).thenReturn(productDetail(ownProduct));
        when(productRepository.findById(ownProduct.getId())).thenReturn(Optional.of(ownProduct));

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(artisan.getPhone(), "ROLE_ARTISAN"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, artisan.getId(), ReportReason.SPAM, null)))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(customer.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.SHOP, ownShop.getId(), ReportReason.WRONG_INFORMATION, null)))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(customer.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.PRODUCT, ownProduct.getId(), ReportReason.FAKE_PROFILE_OR_LISTING, null)))
                .getStatusCode());
    }

    @Test
    void duplicateActiveReportReturnsConflict() {
        Customer caller = activeCustomer("+21620111222");
        Artisan target = activeArtisan(UUID.randomUUID(), "+21620999888");
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(artisanRepository.findById(target.getId())).thenReturn(Optional.of(target));
        when(reportRepository.existsByReporterCustomer_IdAndTargetTypeAndTargetIdAndStatusIn(
                eq(caller.getId()), eq(ReportTargetType.ARTISAN), eq(target.getId()), anySet()))
                .thenReturn(true);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(caller.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, target.getId(), ReportReason.HARASSMENT, null)));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        verify(reportRepository, never()).saveAndFlush(any(Report.class));
    }

    @Test
    void inactiveTargetReturnsNotFound() {
        Customer caller = activeCustomer("+21620111222");
        Artisan target = activeArtisan(UUID.randomUUID(), "+21620999888");
        target.setStatus(UserStatus.SUSPENDED);
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(artisanRepository.findById(target.getId())).thenReturn(Optional.of(target));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(caller.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, target.getId(), ReportReason.SPAM, null)));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void inactiveCallerReturnsUnauthorizedAndAdminIsDenied() {
        Customer caller = activeCustomer("+21620111222");
        caller.setStatus(UserStatus.SUSPENDED);
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));

        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> reportService.createReport(
                        auth(caller.getPhone(), "ROLE_CUSTOMER"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, UUID.randomUUID(), ReportReason.SPAM, null)))
                .getStatusCode());

        assertThrows(
                AccessDeniedException.class,
                () -> reportService.createReport(
                        auth("+21699000111", "ROLE_ADMIN"),
                        new CreateReportRequest(
                                ReportTargetType.ARTISAN, UUID.randomUUID(), ReportReason.SPAM, null)));
    }

    @Test
    void getMyReportsReturnsOnlyCallerReportsPaginated() {
        Customer caller = activeCustomer("+21620111222");
        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setReporterCustomer(caller);
        report.setTargetType(ReportTargetType.ARTISAN);
        report.setTargetId(UUID.randomUUID());
        report.setReason(ReportReason.WRONG_INFORMATION);
        report.setStatus(ReportStatus.OPEN);
        report.setCreatedAt(Instant.now());

        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(reportRepository.findAllByReporterCustomer_IdOrderByCreatedAtDesc(
                caller.getId(), PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(report), PageRequest.of(0, 20), 1));

        ReportPageResponse page = reportService.getMyReports(auth(caller.getPhone(), "ROLE_CUSTOMER"), 0, 20);

        assertEquals(1, page.totalElements());
        assertEquals(ReportReason.WRONG_INFORMATION, page.content().get(0).reason());
        assertNull(page.content().get(0).details());
    }

    private Authentication auth(String phone, String role) {
        return new UsernamePasswordAuthenticationToken(
                phone, "n/a", List.of(new SimpleGrantedAuthority(role)));
    }

    private Customer activeCustomer(String phone) {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone(phone);
        customer.setStatus(UserStatus.ACTIVE);
        return customer;
    }

    private Artisan activeArtisan(UUID id, String phone) {
        Artisan artisan = new Artisan();
        artisan.setId(id);
        artisan.setPhone(phone);
        artisan.setStatus(UserStatus.ACTIVE);
        return artisan;
    }

    private Shop publicShop(UUID id, Customer owner) {
        Shop shop = new Shop();
        shop.setId(id);
        shop.setOwnerCustomer(owner);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        return shop;
    }

    private Product activeProduct(UUID id, Customer seller, ProductModerationStatus moderationStatus) {
        Product product = new Product();
        product.setId(id);
        product.setSellerCustomer(seller);
        product.setShop(publicShop(UUID.randomUUID(), seller));
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(moderationStatus);
        return product;
    }

    private ProductDetailResponse productDetail(Product product) {
        return new ProductDetailResponse(
                product.getId(),
                UUID.randomUUID(),
                "Tools",
                "Saw",
                null,
                "Hand saw",
                new BigDecimal("45.00"),
                ProductCondition.NEUF,
                product.getPublicationStatus(),
                product.getAvailabilityStatus(),
                true,
                false,
                List.of(),
                new ShopPublicResponse(
                        product.getShop().getId(), SellerType.BOUTIQUE, "Shop", null, "Tunis", false,
                        ShopVerificationStatus.VERIFIED, Instant.now()),
                Instant.now());
    }
}
