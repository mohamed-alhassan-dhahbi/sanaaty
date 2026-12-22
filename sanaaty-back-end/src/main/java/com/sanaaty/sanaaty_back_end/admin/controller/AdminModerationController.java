package com.sanaaty.sanaaty_back_end.admin.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.admin.dto.request.HandleReportRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.request.ModerationNoteRequest;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAuditLogPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ProductModerationResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.service.AdminModerationService;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminModerationController {

    private final AdminModerationService moderationService;

    public AdminModerationController(AdminModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @PatchMapping("/products/{productId}/hide")
    public ProductModerationResponse hideProduct(
            Authentication authentication,
            @PathVariable UUID productId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.hideProduct(
                authentication, productId, request == null ? null : request.note());
    }

    @PatchMapping("/products/{productId}/restore")
    public ProductModerationResponse restoreProduct(
            Authentication authentication,
            @PathVariable UUID productId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.restoreProduct(
                authentication, productId, request == null ? null : request.note());
    }

    @PatchMapping("/shops/{shopId}/hide")
    public ShopVerificationStatusResponse hideShop(
            Authentication authentication,
            @PathVariable UUID shopId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.hideShop(
                authentication, shopId, request == null ? null : request.note());
    }

    @PatchMapping("/shops/{shopId}/restore")
    public ShopVerificationStatusResponse restoreShop(
            Authentication authentication,
            @PathVariable UUID shopId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.restoreShop(
                authentication, shopId, request == null ? null : request.note());
    }

    @PatchMapping("/artisans/{artisanId}/hide")
    public AdminAccountStatusResponse hideArtisan(
            Authentication authentication,
            @PathVariable UUID artisanId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.hideArtisan(
                authentication, artisanId, request == null ? null : request.note());
    }

    @PatchMapping("/artisans/{artisanId}/restore")
    public AdminAccountStatusResponse restoreArtisan(
            Authentication authentication,
            @PathVariable UUID artisanId,
            @Valid @RequestBody(required = false) ModerationNoteRequest request) {
        return moderationService.restoreArtisan(
                authentication, artisanId, request == null ? null : request.note());
    }

    @GetMapping("/reports")
    public AdminReportPageResponse listReports(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return moderationService.listReports(status, page, size);
    }

    @PatchMapping("/reports/{reportId}/status")
    public AdminReportResponse handleReport(
            Authentication authentication,
            @PathVariable UUID reportId,
            @Valid @RequestBody HandleReportRequest request) {
        return moderationService.handleReport(
                authentication, reportId, request.status(), request.adminNote());
    }

    @GetMapping("/audit-logs")
    public AdminAuditLogPageResponse listAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return moderationService.listAuditLogs(page, size);
    }
}
