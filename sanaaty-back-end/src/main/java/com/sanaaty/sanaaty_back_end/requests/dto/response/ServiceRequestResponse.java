package com.sanaaty.sanaaty_back_end.requests.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.requests.entity.ServiceRequest;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;

public record ServiceRequestResponse(
        UUID id,
        UUID artisanId,
        String title,
        String description,
        String locationCity,
        String locationArea,
        String locationDirections,
        LocalDate preferredStartDate,
        LocalDate preferredEndDate,
        ServiceRequestStatus status,
        Instant createdAt
) {

    public static ServiceRequestResponse from(ServiceRequest serviceRequest) {
        return new ServiceRequestResponse(
                serviceRequest.getId(),
                serviceRequest.getArtisan().getId(),
                serviceRequest.getTitle(),
                serviceRequest.getDescription(),
                serviceRequest.getLocationCity(),
                serviceRequest.getLocationArea(),
                serviceRequest.getLocationDirections(),
                serviceRequest.getPreferredStartDate(),
                serviceRequest.getPreferredEndDate(),
                serviceRequest.getStatus(),
                serviceRequest.getCreatedAt());
    }
}
