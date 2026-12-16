package com.sanaaty.sanaaty_back_end.requests.controller;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.requests.dto.request.CreateServiceRequestRequest;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.service.ServiceRequestService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/service-requests")
@PreAuthorize("hasRole('CUSTOMER')")
public class ServiceRequestController {

    private final ServiceRequestService serviceRequestService;

    public ServiceRequestController(ServiceRequestService serviceRequestService) {
        this.serviceRequestService = serviceRequestService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceRequestResponse create(
            Authentication authentication,
            @Valid @RequestBody CreateServiceRequestRequest request) {
        return serviceRequestService.create(authentication, request);
    }

    @GetMapping("/me")
    public ServiceRequestHistoryResponse getMyHistory(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return serviceRequestService.getMyHistory(authentication, page, size);
    }

    @PatchMapping("/{requestId}/cancel")
    public ServiceRequestResponse cancel(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.cancelAsCustomer(authentication, requestId);
    }
}
