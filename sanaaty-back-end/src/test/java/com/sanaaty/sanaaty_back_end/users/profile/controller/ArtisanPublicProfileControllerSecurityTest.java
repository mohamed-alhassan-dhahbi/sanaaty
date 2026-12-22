package com.sanaaty.sanaaty_back_end.users.profile.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;
import com.sanaaty.sanaaty_back_end.users.search.service.ArtisanSearchService;

@WebMvcTest(ArtisanPublicProfileController.class)
@Import({SecurityConfig.class, ArtisanPublicProfileController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ArtisanPublicProfileControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ArtisanProfileService artisanProfileService;

    @MockitoBean
    private ArtisanSearchService artisanSearchService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCanReadPublicProfileWithoutPrivateContacts() throws Exception {
        UUID artisanId = UUID.randomUUID();
        when(artisanProfileService.getPublicProfile(artisanId))
                .thenReturn(new ArtisanPublicResponse(
                        artisanId,
                        "Amira",
                        "Ben Ali",
                        VerificationStatus.APPROVED,
                        "Furniture maker",
                        8,
                        Instant.parse("2025-01-01T00:00:00Z"),
                        null,
                        List.of(),
                        List.of(),
                        List.of(),
                        List.of()));

        mockMvc.perform(get("/api/artisans/{artisanId}", artisanId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(artisanId.toString()))
                .andExpect(jsonPath("$.firstName").value("Amira"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.phone").doesNotExist())
                .andExpect(jsonPath("$.whatsapp").doesNotExist())
                .andExpect(jsonPath("$.whatsappUrl").doesNotExist());

        verify(artisanProfileService).getPublicProfile(artisanId);
    }

    @Test
    void anonymousVisitorCannotReadPrivateArtisanProfile() throws Exception {
        mockMvc.perform(get("/api/artisans/me/profile"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(artisanProfileService);
    }

    @Test
    void anonymousVisitorCanSearchArtisansWithDefaultPagination() throws Exception {
        when(artisanSearchService.search(null, null, "restoration", "tun", 0, 20))
                .thenReturn(new ArtisanSearchPageResponse(
                        List.of(), 0, 20, 0, 0, true, true, false));

        mockMvc.perform(get("/api/artisans")
                        .param("keyword", "restoration")
                        .param("city", "tun"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.content").isEmpty());

        verify(artisanSearchService).search(null, null, "restoration", "tun", 0, 20);
    }
}
