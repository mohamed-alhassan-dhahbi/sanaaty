package com.sanaaty.sanaaty_back_end.requests.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.service.ServiceRequestService;

@RestController
@RequestMapping("/api/artisans/me/service-requests")
@PreAuthorize("hasRole('ARTISAN')")
public class ArtisanServiceRequestController {

    private final ServiceRequestService serviceRequestService;

    public ArtisanServiceRequestController(ServiceRequestService serviceRequestService) {
        this.serviceRequestService = serviceRequestService;
    }

    @GetMapping
    public ServiceRequestHistoryResponse getMyRequests(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return serviceRequestService.getArtisanRequests(authentication, page, size);
    }

    @GetMapping("/{requestId}")
    public ServiceRequestResponse getRequest(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.getArtisanRequest(authentication, requestId);
    }

    @PatchMapping("/{requestId}/accept")
    public ServiceRequestResponse accept(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.accept(authentication, requestId);
    }

    @PatchMapping("/{requestId}/refuse")
    public ServiceRequestResponse refuse(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.refuse(authentication, requestId);
    }

    @PatchMapping("/{requestId}/close")
    public ServiceRequestResponse close(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.close(authentication, requestId);
    }

    @PatchMapping("/{requestId}/cancel")
    public ServiceRequestResponse cancel(
            Authentication authentication,
            @PathVariable UUID requestId) {
        return serviceRequestService.cancelAsArtisan(authentication, requestId);
    }
}
