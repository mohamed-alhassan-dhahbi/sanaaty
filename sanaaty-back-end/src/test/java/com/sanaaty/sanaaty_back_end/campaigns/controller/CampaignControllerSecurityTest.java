package com.sanaaty.sanaaty_back_end.campaigns.controller;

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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminPageResponse;
import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.CampaignResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.PublicSponsoredItemResponse;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignEventType;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;
import com.sanaaty.sanaaty_back_end.campaigns.service.CampaignService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;

@WebMvcTest({CampaignController.class, AdminCampaignController.class})
@Import({
    SecurityConfig.class,
    JwtAuthenticationFilter.class,
    InternalServiceAuthFilter.class
})
class CampaignControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CampaignService campaignService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousCanReadSponsoredItemsAndRecordEventsOnly() throws Exception {
        UUID campaignId = UUID.randomUUID();
        when(campaignService.getActiveSponsoredItems(any(Instant.class)))
                .thenReturn(List.of(new PublicSponsoredItemResponse(
                        campaignId, CampaignTargetType.SHOP, UUID.randomUUID(),
                        UUID.randomUUID(), "Shop", "Promo", true, "Sponsorisé",
                        Instant.now().plusSeconds(3600))));

        mockMvc.perform(get("/api/campaigns/sponsored"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].sponsoredLabel").value("Sponsorisé"));

        mockMvc.perform(post("/api/campaigns/{id}/events", campaignId)
                        .param("type", "IMPRESSION"))
                .andExpect(status().isAccepted());

        mockMvc.perform(get("/api/campaigns/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/campaigns"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/admin/campaigns/{id}/approve", campaignId))
                .andExpect(status().isUnauthorized());

        verify(campaignService).recordEvent(eq(campaignId), eq(CampaignEventType.IMPRESSION), any(Instant.class));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotAccessAdminCampaignEndpoints() throws Exception {
        UUID id = UUID.randomUUID();
        mockMvc.perform(get("/api/admin/campaigns"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/campaigns/{id}/approve", id))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/campaigns/expire"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(campaignService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanApproveAndExpireCampaigns() throws Exception {
        UUID id = UUID.randomUUID();
        when(campaignService.approveCampaign(eq(id), any(Instant.class)))
                .thenReturn(new CampaignResponse(
                        id, UUID.randomUUID(), CampaignTargetType.SHOP, null,
                        "Promo", BigDecimal.ZERO, Instant.now(), Instant.now().plusSeconds(3600),
                        CampaignStatus.ACTIVE, "Sponsorisé", 0, 0, Instant.now(), Instant.now()));
        when(campaignService.listAdminCampaigns(null, 0, 20))
                .thenReturn(new AdminPageResponse<>(List.of(), 0, 20, 0, 0, true, true, true));
        when(campaignService.expireEndedCampaigns(any(Instant.class))).thenReturn(2);

        mockMvc.perform(get("/api/admin/campaigns"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(patch("/api/admin/campaigns/{id}/approve", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(post("/api/admin/campaigns/expire"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiredCount").value(2));
    }
}
