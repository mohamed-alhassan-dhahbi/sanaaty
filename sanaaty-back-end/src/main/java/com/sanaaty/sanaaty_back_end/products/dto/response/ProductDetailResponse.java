package com.sanaaty.sanaaty_back_end.products.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;

public record ProductDetailResponse(
        UUID id,
        UUID categoryId,
        String categoryName,
        String name,
        String brand,
        String description,
        BigDecimal price,
        ProductCondition condition,
        ProductPublicationStatus publicationStatus,
        ProductAvailabilityStatus availabilityStatus,
        boolean available,
        boolean sponsored,
        List<ProductImageResponse> images,
        ShopPublicResponse seller,
        Instant createdAt,
        Double distanceKm) {

    public ProductDetailResponse(
            UUID id,
            UUID categoryId,
            String categoryName,
            String name,
            String brand,
            String description,
            BigDecimal price,
            ProductCondition condition,
            ProductPublicationStatus publicationStatus,
            ProductAvailabilityStatus availabilityStatus,
            boolean available,
            boolean sponsored,
            List<ProductImageResponse> images,
            ShopPublicResponse seller,
            Instant createdAt) {
        this(id, categoryId, categoryName, name, brand, description, price, condition,
                publicationStatus, availabilityStatus, available, sponsored, images, seller, createdAt, null);
    }

    public static ProductDetailResponse from(Product product) {
        return from(product, null);
    }

    public static ProductDetailResponse from(Product product, Double distanceKm) {
        return new ProductDetailResponse(
                product.getId(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getName(),
                product.getBrand(),
                product.getDescription(),
                product.getPrice(),
                product.getCondition(),
                product.getPublicationStatus(),
                product.getAvailabilityStatus(),
                product.isAvailable(),
                product.isSponsored(),
                product.getImages().stream().map(ProductImageResponse::from).toList(),
                ShopPublicResponse.from(product.getShop(), distanceKm),
                product.getCreatedAt(),
                distanceKm);
    }
}
