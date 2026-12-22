package com.sanaaty.sanaaty_back_end.shops.dto.response;

import java.util.List;

import org.springframework.data.domain.Page;

public record ShopSearchPageResponse(
        List<ShopPublicResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext
) {

    public static ShopSearchPageResponse from(Page<ShopPublicResponse> results) {
        return new ShopSearchPageResponse(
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
