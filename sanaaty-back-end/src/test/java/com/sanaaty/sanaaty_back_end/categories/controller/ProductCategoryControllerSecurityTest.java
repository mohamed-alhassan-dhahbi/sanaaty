package com.sanaaty.sanaaty_back_end.categories.controller;

import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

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
import com.sanaaty.sanaaty_back_end.categories.service.ProductCategoryService;
import com.sanaaty.sanaaty_back_end.internal.security.InternalServiceAuthFilter;

@WebMvcTest({ProductCategoryController.class, AdminProductCategoryController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, InternalServiceAuthFilter.class})
class ProductCategoryControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductCategoryService categoryService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void anonymousVisitorCanReadActiveCategories() throws Exception {
        org.mockito.Mockito.when(categoryService.getActiveCategories()).thenReturn(List.of());

        mockMvc.perform(get("/api/product-categories"))
                .andExpect(status().isOk());

        verify(categoryService).getActiveCategories();
    }

    @Test
    void anonymousVisitorCannotManageCategories() throws Exception {
        mockMvc.perform(get("/api/admin/product-categories"))
                .andExpect(status().isUnauthorized());
    }
}
