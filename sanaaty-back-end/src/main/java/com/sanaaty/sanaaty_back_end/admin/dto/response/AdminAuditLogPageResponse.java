package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.util.List;

import org.springframework.data.domain.Page;

public record AdminAuditLogPageResponse(
        List<AdminAuditLogResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean empty) {

    public static AdminAuditLogPageResponse from(Page<AdminAuditLogResponse> page) {
        return new AdminAuditLogPageResponse(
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
