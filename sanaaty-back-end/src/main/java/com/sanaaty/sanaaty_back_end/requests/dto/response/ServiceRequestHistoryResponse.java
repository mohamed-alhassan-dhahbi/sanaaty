package com.sanaaty.sanaaty_back_end.requests.dto.response;

import java.util.List;

import org.springframework.data.domain.Page;

public record ServiceRequestHistoryResponse(
        List<ServiceRequestResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext
) {

    public static ServiceRequestHistoryResponse from(Page<ServiceRequestResponse> results) {
        return new ServiceRequestHistoryResponse(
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
