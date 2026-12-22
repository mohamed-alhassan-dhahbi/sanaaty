package com.sanaaty.sanaaty_back_end.requests.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.test.context.support.WithMockUser;

import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;
import com.sanaaty.sanaaty_back_end.requests.service.ServiceRequestService;

@WebMvcTest(ServiceRequestController.class)
@Import({SecurityConfig.class, ServiceRequestController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ServiceRequestControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ServiceRequestService serviceRequestService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCannotCreateOrReadServiceRequests() throws Exception {
        mockMvc.perform(post("/api/service-requests")
                        .contentType("application/json")
                        .content(validRequestBody()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/service-requests/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/service-requests/{requestId}/cancel", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(serviceRequestService);
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanCannotUseCustomerServiceRequestRoutes() throws Exception {
        mockMvc.perform(post("/api/service-requests")
                        .contentType("application/json")
                        .content(validRequestBody()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/service-requests/me"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/service-requests/{requestId}/cancel", UUID.randomUUID()))
                .andExpect(status().isForbidden());

        verifyNoInteractions(serviceRequestService);
    }

    @Test
    @WithMockUser(username = "+21612345678", roles = "CUSTOMER")
    void customerCanCreateRequestAndReadOwnHistory() throws Exception {
        UUID requestId = UUID.randomUUID();
        UUID artisanId = UUID.randomUUID();
        when(serviceRequestService.create(any(Authentication.class), any()))
                .thenReturn(new ServiceRequestResponse(
                        requestId,
                        artisanId,
                        "Bathroom repair",
                        "Repair the leaking tap.",
                        "Tunis",
                        "La Marsa",
                        null,
                        LocalDate.of(2027, 1, 10),
                        LocalDate.of(2027, 1, 12),
                        ServiceRequestStatus.NEW,
                        Instant.parse("2026-12-16T00:00:00Z")));
        when(serviceRequestService.getMyHistory(any(Authentication.class), eq(0), eq(20)))
                .thenReturn(new ServiceRequestHistoryResponse(List.of(), 0, 20, 0, 0, true, true, false));

        mockMvc.perform(post("/api/service-requests")
                        .contentType("application/json")
                        .content(validRequestBody()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(requestId.toString()))
                .andExpect(jsonPath("$.artisanId").value(artisanId.toString()))
                .andExpect(jsonPath("$.status").value("NEW"));

        mockMvc.perform(get("/api/service-requests/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20));

        verify(serviceRequestService).create(any(Authentication.class), any());
        verify(serviceRequestService).getMyHistory(any(Authentication.class), eq(0), eq(20));
    }

    @Test
    @WithMockUser(username = "+21612345678", roles = "CUSTOMER")
    void customerCanCancelTheirRequest() throws Exception {
        UUID requestId = UUID.randomUUID();
        when(serviceRequestService.cancelAsCustomer(any(Authentication.class), eq(requestId)))
                .thenReturn(new ServiceRequestResponse(
                        requestId,
                        UUID.randomUUID(),
                        "Repair",
                        "Repair request.",
                        "Tunis",
                        "La Marsa",
                        null,
                        null,
                        null,
                        ServiceRequestStatus.CANCELLED,
                        Instant.parse("2026-12-16T00:00:00Z")));

        mockMvc.perform(patch("/api/service-requests/{requestId}/cancel", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        verify(serviceRequestService).cancelAsCustomer(any(Authentication.class), eq(requestId));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void rejectsRequestsMissingRequiredLocation() throws Exception {
        mockMvc.perform(post("/api/service-requests")
                        .contentType("application/json")
                        .content("""
                                {
                                  "artisanId": "%s",
                                  "description": "Repair a leaking tap.",
                                  "locationCity": "Tunis"
                                }
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(serviceRequestService);
    }

    private String validRequestBody() {
        return """
                {
                  "artisanId": "%s",
                  "title": "Bathroom repair",
                  "description": "Repair the leaking tap.",
                  "locationCity": "Tunis",
                  "locationArea": "La Marsa",
                  "locationDirections": "Building 4",
                  "preferredStartDate": "2027-01-10",
                  "preferredEndDate": "2027-01-12"
                }
                """.formatted(UUID.randomUUID());
    }
}
