package com.sanaaty.sanaaty_back_end.categories.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;

public record ProductCategoryResponse(
        UUID id,
        String name,
        UUID parentId,
        boolean active) {

    public static ProductCategoryResponse from(ProductCategory category) {
        return new ProductCategoryResponse(
                category.getId(),
                category.getName(),
                category.getParent() == null ? null : category.getParent().getId(),
                category.isActive());
    }
}
