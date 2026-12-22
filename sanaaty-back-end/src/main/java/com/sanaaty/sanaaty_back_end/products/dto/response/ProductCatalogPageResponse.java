package com.sanaaty.sanaaty_back_end.products.dto.response;

import java.util.List;

import org.springframework.data.domain.Page;

public record ProductCatalogPageResponse(
        List<ProductCatalogItemResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext) {

    public static ProductCatalogPageResponse from(Page<ProductCatalogItemResponse> results) {
        return new ProductCatalogPageResponse(
                results.getContent(),
                results.getNumber(),
                results.getSize(),
                results.getTotalElements(),
                results.getTotalPages(),
                results.isFirst(),
                results.isLast(),
                results.hasNext());
    }
}
