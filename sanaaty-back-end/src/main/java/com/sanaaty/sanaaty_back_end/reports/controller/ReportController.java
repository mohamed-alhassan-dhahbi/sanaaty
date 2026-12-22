package com.sanaaty.sanaaty_back_end.reports.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.reports.dto.request.CreateReportRequest;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportPageResponse;
import com.sanaaty.sanaaty_back_end.reports.dto.response.ReportResponse;
import com.sanaaty.sanaaty_back_end.reports.service.ReportService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<ReportResponse> createReport(
            Authentication authentication,
            @Valid @RequestBody CreateReportRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.createReport(authentication, request));
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ReportPageResponse getMyReports(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return reportService.getMyReports(authentication, page, size);
    }
}
