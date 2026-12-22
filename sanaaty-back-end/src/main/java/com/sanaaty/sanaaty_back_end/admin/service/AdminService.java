package com.sanaaty.sanaaty_back_end.admin.service;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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

@Service
public class AdminService {

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;
    private final ReportRepository reportRepository;

    public AdminService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            ShopRepository shopRepository,
            ProductRepository productRepository,
            ReportRepository reportRepository) {
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.shopRepository = shopRepository;
        this.productRepository = productRepository;
        this.reportRepository = reportRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        long openReports = reportRepository.countByStatus(ReportStatus.OPEN);
        long inReviewReports = reportRepository.countByStatus(ReportStatus.IN_REVIEW);

        return new AdminDashboardResponse(
                customerRepository.count(),
                customerRepository.countByStatus(UserStatus.ACTIVE),
                customerRepository.countByStatus(UserStatus.SUSPENDED),
                artisanRepository.count(),
                artisanRepository.countByStatus(UserStatus.ACTIVE),
                artisanRepository.countByStatus(UserStatus.SUSPENDED),
                artisanRepository.countByVerified(VerificationStatus.PENDING),
                shopRepository.count(),
                shopRepository.countByVerificationStatus(ShopVerificationStatus.PENDING),
                shopRepository.countByVerificationStatus(ShopVerificationStatus.VERIFIED),
                shopRepository.countByVerificationStatus(ShopVerificationStatus.SUSPENDED),
                productRepository.count(),
                productRepository.countByPublicationStatus(ProductPublicationStatus.ACTIVE),
                productRepository.countByPublicationStatus(ProductPublicationStatus.SOLD),
                productRepository.countByModerationStatus(ProductModerationStatus.REPORTED),
                productRepository.countByModerationStatus(ProductModerationStatus.UNDER_REVIEW),
                openReports,
                inReviewReports,
                openReports + inReviewReports);
    }

    @Transactional
    public AdminAccountStatusResponse updateCustomerStatus(UUID customerId, UserStatus status) {
        validateModerationAccountStatus(status);
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> notFound("Customer account not found."));
        customer.setStatus(status);
        Customer saved = customerRepository.save(customer);
        return new AdminAccountStatusResponse("CUSTOMER", saved.getId(), saved.getStatus());
    }

    @Transactional
    public AdminAccountStatusResponse updateArtisanStatus(UUID artisanId, UserStatus status) {
        validateModerationAccountStatus(status);
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> notFound("Artisan account not found."));
        artisan.setStatus(status);
        Artisan saved = artisanRepository.save(artisan);
        return new AdminAccountStatusResponse("ARTISAN", saved.getId(), saved.getStatus());
    }

    @Transactional
    public ShopVerificationStatusResponse updateShopVerificationStatus(
            UUID shopId,
            ShopVerificationStatus verificationStatus) {
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> notFound("Shop profile not found."));
        shop.setVerificationStatus(verificationStatus);
        shop.setVerified(verificationStatus == ShopVerificationStatus.VERIFIED);
        Shop saved = shopRepository.save(shop);
        return new ShopVerificationStatusResponse(
                saved.getId(), saved.isVerified(), saved.getVerificationStatus());
    }

    private void validateModerationAccountStatus(UserStatus status) {
        if (status != UserStatus.ACTIVE && status != UserStatus.SUSPENDED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only ACTIVE and SUSPENDED account statuses are supported.");
        }
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
