package com.sanaaty.sanaaty_back_end.admin.dto.request;

import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record HandleReportRequest(
        @NotNull ReportStatus status,
        @Size(max = 1000) String adminNote) {
}
