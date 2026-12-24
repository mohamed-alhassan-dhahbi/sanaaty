package com.sanaaty.sanaaty_back_end.admin.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.admin.dto.request.AccountStatusRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.request.ShopVerificationStatusRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminArtisanResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminCustomerResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminDashboardResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminProductResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminShopResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.service.AdminService;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public AdminDashboardResponse getDashboard() {
        return adminService.getDashboard();
    }

    @GetMapping("/customers")
    public AdminPageResponse<AdminCustomerResponse> listCustomers(
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false, name = "q") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listCustomers(status, keyword, page, size);
    }

    @GetMapping("/artisans")
    public AdminPageResponse<AdminArtisanResponse> listArtisans(
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) VerificationStatus verificationStatus,
            @RequestParam(required = false, name = "q") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listArtisans(status, verificationStatus, keyword, page, size);
    }

    @GetMapping("/shops")
    public AdminPageResponse<AdminShopResponse> listShops(
            @RequestParam(required = false) ShopVerificationStatus verificationStatus,
            @RequestParam(required = false, name = "q") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listShops(verificationStatus, keyword, page, size);
    }

    @GetMapping("/products")
    public AdminPageResponse<AdminProductResponse> listProducts(
            @RequestParam(required = false) ProductPublicationStatus publicationStatus,
            @RequestParam(required = false) ProductModerationStatus moderationStatus,
            @RequestParam(required = false, name = "q") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listProducts(publicationStatus, moderationStatus, keyword, page, size);
    }

    @PatchMapping("/customers/{customerId}/status")
    public AdminAccountStatusResponse updateCustomerStatus(
            @PathVariable UUID customerId,
            @Valid @RequestBody AccountStatusRequest request) {
        return adminService.updateCustomerStatus(customerId, request.status());
    }

    @PatchMapping("/artisans/{artisanId}/status")
    public AdminAccountStatusResponse updateArtisanStatus(
            @PathVariable UUID artisanId,
            @Valid @RequestBody AccountStatusRequest request) {
        return adminService.updateArtisanStatus(artisanId, request.status());
    }

    @PatchMapping("/shops/{shopId}/verification-status")
    public ShopVerificationStatusResponse updateShopVerificationStatus(
            @PathVariable UUID shopId,
            @Valid @RequestBody ShopVerificationStatusRequest request) {
        return adminService.updateShopVerificationStatus(shopId, request.verificationStatus());
    }
}
