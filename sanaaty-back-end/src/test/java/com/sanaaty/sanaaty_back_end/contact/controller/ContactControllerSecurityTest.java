package com.sanaaty.sanaaty_back_end.contact.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.sanaaty.sanaaty_back_end.contact.dto.response.ContactResponse;
import com.sanaaty.sanaaty_back_end.contact.enums.ContactTargetType;
import com.sanaaty.sanaaty_back_end.contact.service.ContactService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;

@WebMvcTest(ContactController.class)
@Import({SecurityConfig.class, ContactController.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ContactControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContactService contactService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCannotReadAnyPrivateContact() throws Exception {
        mockMvc.perform(get("/api/artisans/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/shops/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/products/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(contactService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCannotReadPrivateContactsByDefault() throws Exception {
        mockMvc.perform(get("/api/artisans/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/shops/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/products/{id}/contact", UUID.randomUUID()))
                .andExpect(status().isForbidden());

        verifyNoInteractions(contactService);
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void authenticatedCustomerReceivesArtisanContactWithNoStoreHeader() throws Exception {
        UUID artisanId = UUID.randomUUID();
        when(contactService.getArtisanContact(any(Authentication.class), eq(artisanId)))
                .thenReturn(new ContactResponse(
                        ContactTargetType.ARTISAN, artisanId, "+21622333444", "https://wa.me/21622333444"));

        mockMvc.perform(get("/api/artisans/{id}/contact", artisanId))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.targetType").value("ARTISAN"))
                .andExpect(jsonPath("$.targetId").value(artisanId.toString()))
                .andExpect(jsonPath("$.phone").value("+21622333444"))
                .andExpect(jsonPath("$.whatsappUrl").value("https://wa.me/21622333444"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.address").doesNotExist());

        verify(contactService).getArtisanContact(any(Authentication.class), eq(artisanId));
    }

    @Test
    @WithMockUser(roles = "ARTISAN")
    void authenticatedArtisanReceivesShopAndProductContacts() throws Exception {
        UUID shopId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        when(contactService.getShopContact(any(Authentication.class), eq(shopId)))
                .thenReturn(new ContactResponse(
                        ContactTargetType.SHOP, shopId, "+21655111222", "https://wa.me/21655111222"));
        when(contactService.getProductContact(any(Authentication.class), eq(productId)))
                .thenReturn(new ContactResponse(
                        ContactTargetType.PRODUCT, productId, "+21655111222", "https://wa.me/21655111222"));

        mockMvc.perform(get("/api/shops/{id}/contact", shopId))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.targetType").value("SHOP"))
                .andExpect(jsonPath("$.phone").value("+21655111222"));

        mockMvc.perform(get("/api/products/{id}/contact", productId))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.targetType").value("PRODUCT"))
                .andExpect(jsonPath("$.whatsappUrl").value("https://wa.me/21655111222"));
    }
}
