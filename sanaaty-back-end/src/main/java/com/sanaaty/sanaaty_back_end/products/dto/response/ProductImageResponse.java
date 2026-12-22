package com.sanaaty.sanaaty_back_end.products.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.entity.ProductImage;

public record ProductImageResponse(
        UUID id,
        String url,
        String contentType,
        long sizeBytes,
        int sortOrder) {

    public static ProductImageResponse from(ProductImage image) {
        return new ProductImageResponse(
                image.getId(),
                "/api/products/" + image.getProduct().getId() + "/photos/" + image.getId(),
                image.getContentType(),
                image.getSizeBytes(),
                image.getSortOrder());
    }
}
