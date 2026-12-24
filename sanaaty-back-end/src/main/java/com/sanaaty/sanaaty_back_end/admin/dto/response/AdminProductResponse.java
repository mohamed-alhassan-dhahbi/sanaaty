package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;

public record AdminProductResponse(
        UUID id,
        String name,
        BigDecimal price,
        ProductCondition condition,
        UUID categoryId,
        String categoryName,
        UUID shopId,
        String shopName,
        SellerType sellerType,
        ProductPublicationStatus publicationStatus,
        ProductAvailabilityStatus availabilityStatus,
        ProductModerationStatus moderationStatus,
        boolean sponsored,
        Instant createdAt) {

    public static AdminProductResponse from(Product product) {
        return new AdminProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getCondition(),
                product.getCategory() == null ? null : product.getCategory().getId(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                product.getShop() == null ? null : product.getShop().getId(),
                product.getShop() == null ? null : product.getShop().getTradeName(),
                product.getShop() == null ? null : product.getShop().getSellerType(),
                product.getPublicationStatus(),
                product.getAvailabilityStatus(),
                product.getModerationStatus(),
                product.isSponsored(),
                product.getCreatedAt());
    }
}
