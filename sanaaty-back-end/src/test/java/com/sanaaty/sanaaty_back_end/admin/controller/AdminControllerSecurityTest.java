package com.sanaaty.sanaaty_back_end.admin.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminAccountStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminDashboardResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminPageResponse;
import com.sanaaty.sanaaty_back_end.admin.dto.response.ShopVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.admin.service.AdminService;
import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

@WebMvcTest(AdminController.class)
@Import({SecurityConfig.class, AdminController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class AdminControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AdminService adminService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorGetsUnauthorizedOnAllAdminRoutes() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/customers")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/artisans")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/shops")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/products")).andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/admin/customers/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/admin/artisans/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/admin/shops/{id}/verification-status", UUID.randomUUID())
                        .contentType("application/json").content("{\"verificationStatus\":\"VERIFIED\"}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(adminService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerIsForbiddenFromAdminRoutes() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/customers")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/artisans")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/shops")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/products")).andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/customers/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/artisans/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/shops/{id}/verification-status", UUID.randomUUID())
                        .contentType("application/json").content("{\"verificationStatus\":\"VERIFIED\"}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(adminService);
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanIsForbiddenFromAdminRoutes() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isForbidden());
        verifyNoInteractions(adminService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanReadDashboardAndUpdateAccountAndShopStatuses() throws Exception {
        UUID customerId = UUID.randomUUID();
        UUID artisanId = UUID.randomUUID();
        UUID shopId = UUID.randomUUID();

        when(adminService.getDashboard()).thenReturn(new AdminDashboardResponse(
                10, 9, 1, 5, 4, 1, 2, 3, 1, 2, 0, 20, 15, 2, 1, 0, 4, 1, 5));
        when(adminService.updateCustomerStatus(customerId, UserStatus.SUSPENDED))
                .thenReturn(new AdminAccountStatusResponse("CUSTOMER", customerId, UserStatus.SUSPENDED));
        when(adminService.updateArtisanStatus(artisanId, UserStatus.ACTIVE))
                .thenReturn(new AdminAccountStatusResponse("ARTISAN", artisanId, UserStatus.ACTIVE));
        when(adminService.updateShopVerificationStatus(shopId, ShopVerificationStatus.VERIFIED))
                .thenReturn(new ShopVerificationStatusResponse(shopId, true, ShopVerificationStatus.VERIFIED));

        mockMvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCustomers").value(10))
                .andExpect(jsonPath("$.pendingReports").value(5));

        mockMvc.perform(patch("/api/admin/customers/{id}/status", customerId)
                        .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUSPENDED"));

        mockMvc.perform(patch("/api/admin/artisans/{id}/status", artisanId)
                        .contentType("application/json").content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(patch("/api/admin/shops/{id}/verification-status", shopId)
                        .contentType("application/json").content("{\"verificationStatus\":\"VERIFIED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true))
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));

        verify(adminService).getDashboard();
        verify(adminService).updateCustomerStatus(customerId, UserStatus.SUSPENDED);
        verify(adminService).updateArtisanStatus(artisanId, UserStatus.ACTIVE);
        verify(adminService).updateShopVerificationStatus(shopId, ShopVerificationStatus.VERIFIED);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanListCustomersArtisansShopsAndProducts() throws Exception {
        when(adminService.listCustomers(null, null, 0, 20)).thenReturn(
                new AdminPageResponse<>(List.of(), 0, 20, 0, 0, true, true, true));
        when(adminService.listArtisans(null, null, null, 0, 20)).thenReturn(
                new AdminPageResponse<>(List.of(), 0, 20, 0, 0, true, true, true));
        when(adminService.listShops(null, null, 0, 20)).thenReturn(
                new AdminPageResponse<>(List.of(), 0, 20, 0, 0, true, true, true));
        when(adminService.listProducts(null, null, null, 0, 20)).thenReturn(
                new AdminPageResponse<>(List.of(), 0, 20, 0, 0, true, true, true));

        mockMvc.perform(get("/api/admin/customers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.empty").value(true));
        mockMvc.perform(get("/api/admin/artisans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
        mockMvc.perform(get("/api/admin/shops"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        verify(adminService).listCustomers(null, null, 0, 20);
        verify(adminService).listArtisans(null, null, null, 0, 20);
        verify(adminService).listShops(null, null, 0, 20);
        verify(adminService).listProducts(null, null, null, 0, 20);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void invalidPayloadReturnsBadRequest() throws Exception {
        mockMvc.perform(patch("/api/admin/customers/{id}/status", UUID.randomUUID())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(adminService);
    }
}
