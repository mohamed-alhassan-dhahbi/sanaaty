package com.sanaaty.sanaaty_back_end.products.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;

public record ProductResponse(
        UUID id,
        UUID shopId,
        UUID categoryId,
        String name,
        String brand,
        String description,
        BigDecimal price,
        ProductCondition condition,
        ProductPublicationStatus publicationStatus,
        ProductAvailabilityStatus availabilityStatus,
        ProductModerationStatus moderationStatus,
        List<ProductImageResponse> images,
        Instant createdAt) {

    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getShop() == null ? null : product.getShop().getId(),
                product.getCategory().getId(),
                product.getName(),
                product.getBrand(),
                product.getDescription(),
                product.getPrice(),
                product.getCondition(),
                product.getPublicationStatus(),
                product.getAvailabilityStatus(),
                product.getModerationStatus(),
                product.getImages().stream().map(ProductImageResponse::from).toList(),
                product.getCreatedAt());
    }
}
