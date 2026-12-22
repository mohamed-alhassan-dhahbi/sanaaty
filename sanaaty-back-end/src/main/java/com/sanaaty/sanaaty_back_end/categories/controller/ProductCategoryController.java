package com.sanaaty.sanaaty_back_end.categories.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.categories.dto.response.ProductCategoryResponse;
import com.sanaaty.sanaaty_back_end.categories.service.ProductCategoryService;

@RestController
@RequestMapping("/api/product-categories")
public class ProductCategoryController {

    private final ProductCategoryService categoryService;

    public ProductCategoryController(ProductCategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<ProductCategoryResponse> getActiveCategories() {
        return categoryService.getActiveCategories();
    }
}
