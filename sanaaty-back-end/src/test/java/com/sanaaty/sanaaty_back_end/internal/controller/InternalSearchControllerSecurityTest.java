package com.sanaaty.sanaaty_back_end.internal.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sanaaty.sanaaty_back_end.auth.config.SecurityConfig;
import com.sanaaty.sanaaty_back_end.auth.security.JwtAuthenticationFilter;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogPageResponse;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopSearchPageResponse;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;
import com.sanaaty.sanaaty_back_end.users.search.service.ArtisanSearchService;

@WebMvcTest(InternalSearchController.class)
@Import({
    SecurityConfig.class,
    InternalSearchController.class,
    InternalServiceAuthFilter.class,
    JwtAuthenticationFilter.class
})
@TestPropertySource(properties = "app.internal.api-key=test-internal-service-key")
class InternalSearchControllerSecurityTest {

    private static final String VALID_KEY = "test-internal-service-key";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductCatalogService productCatalogService;

    @MockitoBean
    private ShopProfileService shopProfileService;

    @MockitoBean
    private ArtisanSearchService artisanSearchService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void rejectsRequestsWithoutOrWithInvalidServiceKey() throws Exception {
        mockMvc.perform(get("/api/internal/search/products"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/internal/search/shops")
                        .header(InternalServiceAuthFilter.HEADER_NAME, "wrong-key"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(productCatalogService, shopProfileService, artisanSearchService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void regularCustomerCannotAccessInternalSearchRoutes() throws Exception {
        mockMvc.perform(get("/api/internal/search/artisans"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(artisanSearchService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCannotAccessInternalSearchWithoutServiceRole() throws Exception {
        mockMvc.perform(get("/api/internal/search/products"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(productCatalogService);
    }

    @Test
    void validServiceKeyCanQueryAllInternalSearchEndpoints() throws Exception {
        when(productCatalogService.search(
                any(), any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new ProductCatalogPageResponse(List.of(), 0, 20, 0, 0, true, true, false));
        when(shopProfileService.searchPublicShops(any(), any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new ShopSearchPageResponse(List.of(), 0, 20, 0, 0, true, true, false));
        when(artisanSearchService.search(any(), any(), any(), any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new ArtisanSearchPageResponse(List.of(), 0, 20, 0, 0, true, true, false));

        mockMvc.perform(get("/api/internal/search/products")
                        .header(InternalServiceAuthFilter.HEADER_NAME, VALID_KEY)
                        .param("keyword", "perceuse"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0));

        mockMvc.perform(get("/api/internal/search/shops")
                        .header(InternalServiceAuthFilter.HEADER_NAME, VALID_KEY)
                        .param("city", "Tunis"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(20));

        mockMvc.perform(get("/api/internal/search/artisans")
                        .header(InternalServiceAuthFilter.HEADER_NAME, VALID_KEY)
                        .param("keyword", "plombier"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/internal/search/services")
                        .header(InternalServiceAuthFilter.HEADER_NAME, VALID_KEY)
                        .param("keyword", "depannage"))
                .andExpect(status().isOk());

        verify(productCatalogService).search(
                any(), any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), anyInt(), anyInt());
        verify(shopProfileService).searchPublicShops(any(), any(), any(), any(), any(), anyInt(), anyInt());
        verify(artisanSearchService, org.mockito.Mockito.times(2))
                .search(any(), any(), any(), any(), any(), any(), any(), anyInt(), anyInt());
    }
}
