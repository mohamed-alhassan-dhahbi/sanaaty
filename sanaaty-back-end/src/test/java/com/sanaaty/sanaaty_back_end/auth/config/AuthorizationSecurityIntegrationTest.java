package com.sanaaty.sanaaty_back_end.auth.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.RequestDispatcher;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.auth.dto.request.LoginRequest;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.auth.service.AuthService;
import com.sanaaty.sanaaty_back_end.favorites.service.FavoriteService;
import com.sanaaty.sanaaty_back_end.trades.service.TradeCatalogService;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanProfileRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanProfileResponse;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;
import com.sanaaty.sanaaty_back_end.users.service.UserProfileService;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AuthorizationSecurityIntegrationTest.SecuredTestRoutes.class)
class AuthorizationSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserProfileService userProfileService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private TradeCatalogService tradeCatalogService;

    @MockitoBean
    private ArtisanProfileService artisanProfileService;

    @MockitoBean
    private FavoriteService favoriteService;

    @Autowired
    private JwtService jwtService;

    @Test
    void onlyKnownPostAuthenticationRoutesArePublic() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/auth/not-public"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anonymousVisitorCanReadThePublicProductCatalog() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk());
    }

    @Test
    void anonymousVisitorCanReadPublicTradeCatalog() throws Exception {
        when(tradeCatalogService.getActiveTrades()).thenReturn(List.of());

        mockMvc.perform(get("/api/trades"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/trades/{tradeId}/specialties", UUID.randomUUID()))
                .andExpect(status().isOk());
    }

    @Test
    void anonymousVisitorCanRequestProductDetailsButNotSellerInventory() throws Exception {
        mockMvc.perform(get("/api/products/{productId}", UUID.randomUUID()))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/products/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void errorDispatchKeepsOriginalStatusForAnonymousVisitors() throws Exception {
        mockMvc.perform(get("/error")
                        .with(request -> {
                            request.setDispatcherType(DispatcherType.ERROR);
                            request.setAttribute(RequestDispatcher.ERROR_STATUS_CODE, 404);
                            return request;
                        }))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/error"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anonymousVisitorCannotReadOrAddFavorites() throws Exception {
        mockMvc.perform(get("/api/favorites"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/favorites")
                        .contentType("application/json")
                        .content("""
                                {"targetType":"PRODUCT","targetId":"%s"}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCanReadPrivateFavorites() throws Exception {
        when(favoriteService.getMyFavorites(any(Authentication.class))).thenReturn(List.of());

        mockMvc.perform(get("/api/favorites"))
                .andExpect(status().isOk());

        verify(favoriteService).getMyFavorites(any(Authentication.class));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminRoleCannotReadFavoritesAsAnotherAccountType() throws Exception {
        mockMvc.perform(get("/api/favorites"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(favoriteService);
    }

    @Test
    void invalidLoginCredentialsReturnUnauthorized() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Invalid credentials"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"identifier":"customer@example.test","password":"wrong-password"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenForAccountWithChangedPhoneIsRejectedAsUnauthorized() throws Exception {
        String token = jwtService.generateAccessToken(
                User.withUsername("+21600000000").password("unused").roles("CUSTOMER").build());

        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anonymousVisitorCannotAccessProtectedResource() throws Exception {
        mockMvc.perform(get("/security-test/seller"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void simpleCustomerCannotAccessSellerResource() throws Exception {
        mockMvc.perform(get("/security-test/seller"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanCanAccessSellerResource() throws Exception {
        mockMvc.perform(get("/security-test/seller"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "SELLER")
    void shopOwnerCanAccessSellerResource() throws Exception {
        mockMvc.perform(get("/security-test/seller"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotAccessAdminResource() throws Exception {
        mockMvc.perform(get("/security-test/admin"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotReadAdminTradeCatalog() throws Exception {
        mockMvc.perform(get("/api/admin/trades"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(tradeCatalogService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotReadArtisanPrivateProfile() throws Exception {
        mockMvc.perform(get("/api/artisans/me/profile"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(artisanProfileService);
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanCanReadOwnPrivateProfile() throws Exception {
        when(artisanProfileService.getMyProfile(any(Authentication.class)))
                .thenReturn(new ArtisanProfileResponse(
                        UUID.randomUUID(), null, List.of(), List.of(),
                        List.of(), List.of(), VerificationStatus.PENDING));

        mockMvc.perform(get("/api/artisans/me/profile"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void artisanCanReplaceOwnProfile() throws Exception {
        UUID artisanId = UUID.randomUUID();
        when(artisanProfileService.updateMyProfile(
                any(Authentication.class), any(ArtisanProfileRequest.class)))
                .thenReturn(new ArtisanProfileResponse(
                        artisanId, null, List.of(), List.of(), List.of(), List.of(),
                        VerificationStatus.PENDING));

        mockMvc.perform(put("/api/artisans/me/profile")
                        .contentType("application/json")
                        .content("""
                                {
                                  "tradeId": "%s",
                                  "specialtyIds": [],
                                  "services": [{"name": "Furniture repair", "description": "Small repairs"}],
                                  "serviceAreas": [{"city": "Tunis", "area": "La Marsa"}],
                                  "openingHours": [{
                                    "dayOfWeek": "MONDAY",
                                    "opensAt": "09:00:00",
                                    "closesAt": "17:00:00"
                                  }]
                                }
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isOk());

        verify(artisanProfileService).updateMyProfile(
                any(Authentication.class), any(ArtisanProfileRequest.class));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotChangeArtisanVerificationStatus() throws Exception {
        mockMvc.perform(patch(
                        "/api/admin/artisans/{artisanId}/verification-status",
                        UUID.randomUUID())
                        .contentType("application/json")
                        .content("{\"verificationStatus\":\"APPROVED\"}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(artisanProfileService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void administratorCanChangeArtisanVerificationStatus() throws Exception {
        UUID artisanId = UUID.randomUUID();
        when(artisanProfileService.updateVerificationStatus(artisanId, VerificationStatus.APPROVED))
                .thenReturn(new ArtisanVerificationStatusResponse(artisanId, VerificationStatus.APPROVED));

        mockMvc.perform(patch("/api/admin/artisans/{artisanId}/verification-status", artisanId)
                        .contentType("application/json")
                        .content("{\"verificationStatus\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        verify(artisanProfileService).updateVerificationStatus(artisanId, VerificationStatus.APPROVED);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanAccessAdminResource() throws Exception {
        mockMvc.perform(get("/security-test/admin"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCanDeactivateOwnAccount() throws Exception {
        mockMvc.perform(patch("/api/users/me/deactivate"))
                .andExpect(status().isNoContent());

        verify(userProfileService).deactivateMyAccount(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void administratorCannotDeactivateOwnAccountThroughApi() throws Exception {
        mockMvc.perform(patch("/api/users/me/deactivate"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userProfileService);
    }

    @RestController
    static class SecuredTestRoutes {

        @GetMapping("/security-test/seller")
        @PreAuthorize("hasAnyRole('ARTISAN', 'SELLER', 'ADMIN')")
        String sellerResource() {
            return "allowed";
        }

        @GetMapping("/security-test/admin")
        @PreAuthorize("hasRole('ADMIN')")
        String adminResource() {
            return "allowed";
        }
    }
}
