package com.sanaaty.sanaaty_back_end.categories.controller;

import java.util.UUID;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.categories.dto.request.ProductCategoryActivationRequest;
import com.sanaaty.sanaaty_back_end.categories.dto.request.ProductCategoryRequest;
import com.sanaaty.sanaaty_back_end.categories.dto.response.ProductCategoryResponse;
import com.sanaaty.sanaaty_back_end.categories.service.ProductCategoryService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/product-categories")
public class AdminProductCategoryController {

    private final ProductCategoryService categoryService;

    public AdminProductCategoryController(ProductCategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProductCategoryResponse> getAllCategories() {
        return categoryService.getAllCategories();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProductCategoryResponse> createCategory(
            @Valid @RequestBody ProductCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(categoryService.createCategory(request));
    }

    @PutMapping("/{categoryId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductCategoryResponse updateCategory(
            @PathVariable UUID categoryId,
            @Valid @RequestBody ProductCategoryRequest request) {
        return categoryService.updateCategory(categoryId, request);
    }

    @PatchMapping("/{categoryId}/activation")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductCategoryResponse setCategoryActive(
            @PathVariable UUID categoryId,
            @Valid @RequestBody ProductCategoryActivationRequest request) {
        return categoryService.setCategoryActive(categoryId, request.active());
    }

    @DeleteMapping("/{categoryId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCategory(@PathVariable UUID categoryId) {
        categoryService.deleteCategory(categoryId);
        return ResponseEntity.noContent().build();
    }
}
