package com.sanaaty.sanaaty_back_end.reports.dto.response;

import java.util.List;

import org.springframework.data.domain.Page;

public record ReportPageResponse(
        List<ReportResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean empty) {

    public static ReportPageResponse from(Page<ReportResponse> page) {
        return new ReportPageResponse(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast(),
                page.isEmpty());
    }
}
