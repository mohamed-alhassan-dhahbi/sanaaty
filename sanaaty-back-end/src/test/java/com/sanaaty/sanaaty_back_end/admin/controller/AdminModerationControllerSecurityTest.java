package com.sanaaty.sanaaty_back_end.admin.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAuditLogPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminReportResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ProductModerationResponse;
import com.sanaaty.sanaaty_back_end.admin.service.AdminModerationService;
import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;

@WebMvcTest(AdminModerationController.class)
@Import({SecurityConfig.class, AdminModerationController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class AdminModerationControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AdminModerationService moderationService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorGetsUnauthorized() throws Exception {
        mockMvc.perform(patch("/api/admin/products/{id}/hide", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/reports")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/audit-logs")).andExpect(status().isUnauthorized());

        verifyNoInteractions(moderationService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerIsForbidden() throws Exception {
        mockMvc.perform(patch("/api/admin/products/{id}/hide", UUID.randomUUID()))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/reports/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{\"status\":\"IN_REVIEW\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/audit-logs")).andExpect(status().isForbidden());

        verifyNoInteractions(moderationService);
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanIsForbidden() throws Exception {
        mockMvc.perform(patch("/api/admin/shops/{id}/hide", UUID.randomUUID()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/reports")).andExpect(status().isForbidden());

        verifyNoInteractions(moderationService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanModerateProductsHandleReportsAndReadAuditLogs() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();

        when(moderationService.hideProduct(any(Authentication.class), eq(productId), eq("Suspicious")))
                .thenReturn(new ProductModerationResponse(
                        productId, ProductPublicationStatus.HIDDEN,
                        ProductAvailabilityStatus.IN_STOCK, ProductModerationStatus.UNDER_REVIEW));
        when(moderationService.handleReport(
                any(Authentication.class), eq(reportId), eq(ReportStatus.RESOLVED), eq("Done")))
                .thenReturn(new AdminReportResponse(
                        reportId, "CUSTOMER", UUID.randomUUID(), ReportTargetType.PRODUCT,
                        productId, ReportReason.SCAM_OR_FRAUD, "Fake", ReportStatus.RESOLVED,
                        "Done", UUID.randomUUID(), Instant.now(), Instant.now()));
        when(moderationService.listReports(ReportStatus.OPEN, 0, 20))
                .thenReturn(new AdminReportPageResponse(List.of(), 0, 20, 0, 0, true, true, true));
        when(moderationService.listAuditLogs(0, 20))
                .thenReturn(new AdminAuditLogPageResponse(List.of(), 0, 20, 0, 0, true, true, true));

        mockMvc.perform(patch("/api/admin/products/{id}/hide", productId)
                        .contentType("application/json").content("{\"note\":\"Suspicious\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publicationStatus").value("HIDDEN"))
                .andExpect(jsonPath("$.moderationStatus").value("UNDER_REVIEW"));

        mockMvc.perform(patch("/api/admin/reports/{id}/status", reportId)
                        .contentType("application/json").content("{\"status\":\"RESOLVED\",\"adminNote\":\"Done\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.adminNote").value("Done"));

        mockMvc.perform(get("/api/admin/reports").param("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0));

        mockMvc.perform(get("/api/admin/audit-logs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(20));

        verify(moderationService).hideProduct(any(Authentication.class), eq(productId), eq("Suspicious"));
        verify(moderationService).handleReport(
                any(Authentication.class), eq(reportId), eq(ReportStatus.RESOLVED), eq("Done"));
    }
}
