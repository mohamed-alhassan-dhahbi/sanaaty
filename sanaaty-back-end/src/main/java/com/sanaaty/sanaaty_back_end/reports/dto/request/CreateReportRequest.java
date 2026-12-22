package com.sanaaty.sanaaty_back_end.reports.dto.request;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(
        @NotNull ReportTargetType targetType,
        @NotNull UUID targetId,
        @NotNull ReportReason reason,
        @Size(max = 1000) String details) {
}
