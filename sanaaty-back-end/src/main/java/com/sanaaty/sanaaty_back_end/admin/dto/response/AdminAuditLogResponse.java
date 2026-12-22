package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.admin.entity.AdminAuditLog;
import com.sanaaty.sanaaty_back_end.admin.enums.AdminAuditTargetType;

public record AdminAuditLogResponse(
        UUID id,
        UUID adminId,
        String action,
        AdminAuditTargetType targetType,
        UUID targetId,
        String note,
        Instant createdAt) {

    public static AdminAuditLogResponse from(AdminAuditLog log) {
        return new AdminAuditLogResponse(
                log.getId(),
                log.getAdmin().getId(),
                log.getAction(),
                log.getTargetType(),
                log.getTargetId(),
                log.getNote(),
                log.getCreatedAt());
    }
}
