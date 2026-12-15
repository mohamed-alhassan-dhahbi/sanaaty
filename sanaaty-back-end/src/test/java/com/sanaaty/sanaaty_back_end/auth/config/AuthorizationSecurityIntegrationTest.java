package com.sanaaty.sanaaty_back_end.auth.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.users.service.UserProfileService;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AuthorizationSecurityIntegrationTest.SecuredTestRoutes.class)
class AuthorizationSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserProfileService userProfileService;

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
