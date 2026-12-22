package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;

public record AdminReportResponse(
        UUID id,
        String reporterType,
        UUID reporterId,
        ReportTargetType targetType,
        UUID targetId,
        ReportReason reason,
        String details,
        ReportStatus status,
        String adminNote,
        UUID handledByAdminId,
        Instant createdAt,
        Instant updatedAt) {

    public static AdminReportResponse from(Report report) {
        String reporterType = report.getReporterCustomer() != null ? "CUSTOMER" : "ARTISAN";
        UUID reporterId = report.getReporterCustomer() != null
                ? report.getReporterCustomer().getId()
                : report.getReporterArtisan().getId();
        UUID handledByAdminId = report.getHandledByAdmin() == null
                ? null
                : report.getHandledByAdmin().getId();
        return new AdminReportResponse(
                report.getId(),
                reporterType,
                reporterId,
                report.getTargetType(),
                report.getTargetId(),
                report.getReason(),
                report.getDetails(),
                report.getStatus(),
                report.getAdminNote(),
                handledByAdminId,
                report.getCreatedAt(),
                report.getUpdatedAt());
    }
}
