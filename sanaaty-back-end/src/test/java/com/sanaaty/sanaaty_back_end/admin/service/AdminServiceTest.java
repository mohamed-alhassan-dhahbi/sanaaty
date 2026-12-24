package com.sanaaty.sanaaty_back_end.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminDashboardResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.repository.ReportRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private ArtisanRepository artisanRepository;

    @Mock
    private ShopRepository shopRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ReportRepository reportRepository;

    @InjectMocks
    private AdminService adminService;

    @Test
    void getDashboardAggregatesAccountContentAndPendingReportCounts() {
        when(customerRepository.count()).thenReturn(20L);
        when(customerRepository.countByStatus(UserStatus.ACTIVE)).thenReturn(17L);
        when(customerRepository.countByStatus(UserStatus.SUSPENDED)).thenReturn(2L);
        when(artisanRepository.count()).thenReturn(10L);
        when(artisanRepository.countByStatus(UserStatus.ACTIVE)).thenReturn(8L);
        when(artisanRepository.countByStatus(UserStatus.SUSPENDED)).thenReturn(1L);
        when(artisanRepository.countByVerified(VerificationStatus.PENDING)).thenReturn(3L);
        when(shopRepository.count()).thenReturn(6L);
        when(shopRepository.countByVerificationStatus(ShopVerificationStatus.PENDING)).thenReturn(2L);
        when(shopRepository.countByVerificationStatus(ShopVerificationStatus.VERIFIED)).thenReturn(3L);
        when(shopRepository.countByVerificationStatus(ShopVerificationStatus.SUSPENDED)).thenReturn(1L);
        when(productRepository.count()).thenReturn(50L);
        when(productRepository.countByPublicationStatus(ProductPublicationStatus.ACTIVE)).thenReturn(40L);
        when(productRepository.countByPublicationStatus(ProductPublicationStatus.SOLD)).thenReturn(5L);
        when(productRepository.countByModerationStatus(ProductModerationStatus.REPORTED)).thenReturn(4L);
        when(productRepository.countByModerationStatus(ProductModerationStatus.UNDER_REVIEW)).thenReturn(1L);
        when(reportRepository.countByStatus(ReportStatus.OPEN)).thenReturn(7L);
        when(reportRepository.countByStatus(ReportStatus.IN_REVIEW)).thenReturn(3L);

        AdminDashboardResponse dashboard = adminService.getDashboard();

        assertEquals(20L, dashboard.totalCustomers());
        assertEquals(17L, dashboard.activeCustomers());
        assertEquals(2L, dashboard.suspendedCustomers());
        assertEquals(10L, dashboard.totalArtisans());
        assertEquals(3L, dashboard.pendingArtisans());
        assertEquals(6L, dashboard.totalShops());
        assertEquals(3L, dashboard.verifiedShops());
        assertEquals(50L, dashboard.totalProducts());
        assertEquals(4L, dashboard.reportedProducts());
        assertEquals(7L, dashboard.openReports());
        assertEquals(3L, dashboard.inReviewReports());
        assertEquals(10L, dashboard.pendingReports());
    }

    @Test
    void suspendsAndReactivatesCustomerAndArtisanAccounts() {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setStatus(UserStatus.ACTIVE);
        Artisan artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setStatus(UserStatus.SUSPENDED);

        when(customerRepository.findById(customer.getId())).thenReturn(Optional.of(customer));
        when(customerRepository.save(any(Customer.class))).thenAnswer(i -> i.getArgument(0));
        when(artisanRepository.findById(artisan.getId())).thenReturn(Optional.of(artisan));
        when(artisanRepository.save(any(Artisan.class))).thenAnswer(i -> i.getArgument(0));

        AdminAccountStatusResponse suspended =
                adminService.updateCustomerStatus(customer.getId(), UserStatus.SUSPENDED);
        AdminAccountStatusResponse reactivated =
                adminService.updateArtisanStatus(artisan.getId(), UserStatus.ACTIVE);

        assertEquals("CUSTOMER", suspended.accountType());
        assertEquals(UserStatus.SUSPENDED, suspended.status());
        assertEquals("ARTISAN", reactivated.accountType());
        assertEquals(UserStatus.ACTIVE, reactivated.status());
    }

    @Test
    void rejectsUnsupportedAccountStatusesAndMissingAccounts() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateCustomerStatus(UUID.randomUUID(), UserStatus.BLOCKED))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateArtisanStatus(UUID.randomUUID(), UserStatus.INACTIVE))
                .getStatusCode());

        UUID missingId = UUID.randomUUID();
        when(customerRepository.findById(missingId)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateCustomerStatus(missingId, UserStatus.SUSPENDED))
                .getStatusCode());
    }

    @Test
    void updatesShopVerificationStatusAndSyncsVerifiedFlag() {
        Shop shop = new Shop();
        shop.setId(UUID.randomUUID());
        shop.setVerificationStatus(ShopVerificationStatus.PENDING);
        shop.setVerified(false);

        when(shopRepository.findById(shop.getId())).thenReturn(Optional.of(shop));
        when(shopRepository.save(any(Shop.class))).thenAnswer(i -> i.getArgument(0));

        ShopVerificationStatusResponse verified =
                adminService.updateShopVerificationStatus(shop.getId(), ShopVerificationStatus.VERIFIED);
        assertTrue(verified.verified());
        assertEquals(ShopVerificationStatus.VERIFIED, verified.verificationStatus());

        ShopVerificationStatusResponse suspended =
                adminService.updateShopVerificationStatus(shop.getId(), ShopVerificationStatus.SUSPENDED);
        assertFalse(suspended.verified());
        assertEquals(ShopVerificationStatus.SUSPENDED, suspended.verificationStatus());
        verify(shopRepository, org.mockito.Mockito.times(2)).save(shop);
    }

    @Test
    void rejectsInvalidAdminListPagination() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listCustomers(null, null, -1, 20))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listArtisans(null, null, null, 0, 101))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listShops(null, null, 0, 0))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listProducts(null, null, null, -1, 20))
                .getStatusCode());
    }

    @Test
    void missingShopReturnsNotFound() {
        UUID missingId = UUID.randomUUID();
        when(shopRepository.findById(missingId)).thenReturn(Optional.empty());

        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateShopVerificationStatus(missingId, ShopVerificationStatus.VERIFIED))
                .getStatusCode());
    }
}
