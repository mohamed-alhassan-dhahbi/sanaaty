package com.sanaaty.sanaaty_back_end.shops.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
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
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;

@WebMvcTest(ShopProfileController.class)
@Import({SecurityConfig.class, ShopProfileController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ShopProfileControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ShopProfileService shopProfileService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCanReadPublicShopWithoutPrivateContacts() throws Exception {
        UUID shopId = UUID.randomUUID();
        when(shopProfileService.getPublicProfile(shopId)).thenReturn(
                new ShopPublicResponse(
                        shopId,
                        SellerType.BOUTIQUE,
                        "Boutique Sana",
                        "Produits locaux",
                        "Tunis",
                        false,
                        ShopVerificationStatus.PENDING,
                        Instant.parse("2025-01-01T00:00:00Z")));

        mockMvc.perform(get("/api/shops/{shopId}", shopId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(shopId.toString()))
                .andExpect(jsonPath("$.tradeName").value("Boutique Sana"))
                .andExpect(jsonPath("$.address").doesNotExist())
                .andExpect(jsonPath("$.phone").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist());

        verify(shopProfileService).getPublicProfile(shopId);
    }

    @Test
    void anonymousVisitorCannotReadPrivateShopProfile() throws Exception {
        mockMvc.perform(get("/api/shops/me"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(shopProfileService);
    }
}
