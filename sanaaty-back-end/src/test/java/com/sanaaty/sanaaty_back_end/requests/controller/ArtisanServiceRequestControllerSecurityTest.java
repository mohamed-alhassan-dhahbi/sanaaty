package com.sanaaty.sanaaty_back_end.requests.controller;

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

import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;
import com.sanaaty.sanaaty_back_end.requests.service.ServiceRequestService;

@WebMvcTest(ArtisanServiceRequestController.class)
@Import({SecurityConfig.class, ArtisanServiceRequestController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ArtisanServiceRequestControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ServiceRequestService serviceRequestService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCannotReadOrChangeArtisanRequests() throws Exception {
        UUID requestId = UUID.randomUUID();

        mockMvc.perform(get("/api/artisans/me/service-requests"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/accept", requestId))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(serviceRequestService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotUseArtisanRequestRoutes() throws Exception {
        UUID requestId = UUID.randomUUID();

        mockMvc.perform(get("/api/artisans/me/service-requests"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/accept", requestId))
                .andExpect(status().isForbidden());

        verifyNoInteractions(serviceRequestService);
    }

    @Test
    @WithMockUser(username = "+21612345678", roles = "ARTISAN")
    void artisanCanReadTheirRequestsAndAcceptAConsultedRequest() throws Exception {
        UUID requestId = UUID.randomUUID();
        ServiceRequestResponse consultedRequest = request(requestId, ServiceRequestStatus.CONSULTED);
        when(serviceRequestService.getArtisanRequests(any(Authentication.class), eq(0), eq(20)))
                .thenReturn(new ServiceRequestHistoryResponse(
                        List.of(consultedRequest), 0, 20, 1, 1, true, true, false));
        when(serviceRequestService.getArtisanRequest(any(Authentication.class), eq(requestId)))
                .thenReturn(consultedRequest);
        when(serviceRequestService.accept(any(Authentication.class), eq(requestId)))
                .thenReturn(request(requestId, ServiceRequestStatus.ACCEPTED));

        mockMvc.perform(get("/api/artisans/me/service-requests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].status").value("CONSULTED"));
        mockMvc.perform(get("/api/artisans/me/service-requests/{requestId}", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.locationDirections").value("Building 4"));
        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/accept", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        verify(serviceRequestService).getArtisanRequests(any(Authentication.class), eq(0), eq(20));
        verify(serviceRequestService).getArtisanRequest(any(Authentication.class), eq(requestId));
        verify(serviceRequestService).accept(any(Authentication.class), eq(requestId));
    }

    @Test
    @WithMockUser(username = "+21612345678", roles = "ARTISAN")
    void artisanStatusRoutesDelegateToTheirDedicatedTransitions() throws Exception {
        UUID requestId = UUID.randomUUID();
        when(serviceRequestService.refuse(any(Authentication.class), eq(requestId)))
                .thenReturn(request(requestId, ServiceRequestStatus.REFUSED));
        when(serviceRequestService.close(any(Authentication.class), eq(requestId)))
                .thenReturn(request(requestId, ServiceRequestStatus.CLOSED));
        when(serviceRequestService.cancelAsArtisan(any(Authentication.class), eq(requestId)))
                .thenReturn(request(requestId, ServiceRequestStatus.CANCELLED));

        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/refuse", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUSED"));
        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/close", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
        mockMvc.perform(patch("/api/artisans/me/service-requests/{requestId}/cancel", requestId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        verify(serviceRequestService).refuse(any(Authentication.class), eq(requestId));
        verify(serviceRequestService).close(any(Authentication.class), eq(requestId));
        verify(serviceRequestService).cancelAsArtisan(any(Authentication.class), eq(requestId));
    }

    private ServiceRequestResponse request(UUID requestId, ServiceRequestStatus requestStatus) {
        return new ServiceRequestResponse(
                requestId,
                UUID.randomUUID(),
                "Bathroom repair",
                "Repair the leaking tap.",
                "Tunis",
                "La Marsa",
                "Building 4",
                null,
                null,
                requestStatus,
                Instant.parse("2026-12-16T00:00:00Z"));
    }
}
