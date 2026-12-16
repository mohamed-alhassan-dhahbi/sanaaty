package com.sanaaty.sanaaty_back_end.users.search.dto;

import java.util.List;

import org.springframework.data.domain.Page;

import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;

public record ArtisanSearchPageResponse(
        List<ArtisanPublicResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext
) {

    public static ArtisanSearchPageResponse from(Page<ArtisanPublicResponse> results) {
        return new ArtisanSearchPageResponse(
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
