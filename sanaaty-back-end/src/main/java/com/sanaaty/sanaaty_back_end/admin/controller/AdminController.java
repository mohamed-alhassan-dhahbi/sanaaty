package com.sanaaty.sanaaty_back_end.admin.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.admin.dto.request.AccountStatusRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.request.ShopVerificationStatusRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminDashboardResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.service.AdminService;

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
