package com.sanaaty.sanaaty_back_end.products.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;

public record ProductCatalogItemResponse(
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
        boolean available,
        boolean sponsored,
        List<ProductImageResponse> images,
        SellerType sellerType,
        String sellerName,
        String city,
        boolean sellerVerified,
        Instant createdAt,
        Double distanceKm) {

    public ProductCatalogItemResponse(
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
            boolean available,
            boolean sponsored,
            List<ProductImageResponse> images,
            SellerType sellerType,
            String sellerName,
            String city,
            boolean sellerVerified,
            Instant createdAt) {
        this(id, shopId, categoryId, name, brand, description, price, condition,
                publicationStatus, availabilityStatus, available, sponsored, images,
                sellerType, sellerName, city, sellerVerified, createdAt, null);
    }

    public static ProductCatalogItemResponse from(Product product) {
        return from(product, null);
    }

    public static ProductCatalogItemResponse from(Product product, Double distanceKm) {
        return new ProductCatalogItemResponse(
                product.getId(),
                product.getShop().getId(),
                product.getCategory().getId(),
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
                product.getShop().getSellerType(),
                product.getShop().getTradeName(),
                product.getShop().getCity(),
                product.getShop().isVerified(),
                product.getCreatedAt(),
                distanceKm);
    }
}
