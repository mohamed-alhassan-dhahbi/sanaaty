package com.sanaaty.sanaaty_back_end.reports.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import com.sanaaty.sanaaty_back_end.reports.dto.request.CreateReportRequest;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportPageResponse;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportResponse;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;
import com.sanaaty.sanaaty_back_end.reports.service.ReportService;

@WebMvcTest(ReportController.class)
@Import({SecurityConfig.class, ReportController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ReportControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReportService reportService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCannotSubmitOrListReports() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType("application/json")
                        .content("""
                                {"targetType":"PRODUCT","targetId":"%s","reason":"SPAM"}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/reports/me"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(reportService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCannotSubmitReportsThroughUserEndpoint() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType("application/json")
                        .content("""
                                {"targetType":"PRODUCT","targetId":"%s","reason":"SPAM"}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/reports/me"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(reportService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCanSubmitReportAndReadOwnReports() throws Exception {
        UUID reportId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        when(reportService.createReport(any(Authentication.class), any(CreateReportRequest.class)))
                .thenReturn(new ReportResponse(
                        reportId, ReportTargetType.PRODUCT, targetId,
                        ReportReason.OTHER, "Fake item", ReportStatus.OPEN,
                        Instant.parse("2026-12-20T16:00:00Z")));
        when(reportService.getMyReports(any(Authentication.class), any(Integer.class), any(Integer.class)))
                .thenReturn(new ReportPageResponse(List.of(), 0, 20, 0, 0, true, true, true));

        mockMvc.perform(post("/api/reports")
                        .contentType("application/json")
                        .content("""
                                {
                                  "targetType": "PRODUCT",
                                  "targetId": "%s",
                                  "reason": "OTHER",
                                  "details": "Fake item"
                                }
                                """.formatted(targetId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(reportId.toString()))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.reason").value("OTHER"));

        mockMvc.perform(get("/api/reports/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20));

        verify(reportService).createReport(any(Authentication.class), any(CreateReportRequest.class));
        verify(reportService).getMyReports(any(Authentication.class), any(Integer.class), any(Integer.class));
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void invalidPayloadReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(reportService);
    }
}
