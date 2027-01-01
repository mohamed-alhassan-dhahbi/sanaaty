package com.sanaaty.sanaaty_back_end.requests.service;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.requests.dto.request.CreateServiceRequestRequest;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.entity.ServiceRequest;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;
import com.sanaaty.sanaaty_back_end.requests.repository.ServiceRequestRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class ServiceRequestService {

    public static final int MAX_PAGE_SIZE = 100;
    private static final String REQUEST_NOT_FOUND = "Service request not found.";

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final ServiceRequestRepository serviceRequestRepository;

    public ServiceRequestService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            ServiceRequestRepository serviceRequestRepository) {
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.serviceRequestRepository = serviceRequestRepository;
    }

    @Transactional
    public ServiceRequestResponse create(
            Authentication authentication,
            CreateServiceRequestRequest request) {
        Customer customer = customerRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        Artisan artisan = artisanRepository.findByIdAndStatus(request.artisanId(), UserStatus.ACTIVE)
                .orElseThrow(() -> notFound("Active artisan not found."));
        validateDateRange(request);

        ServiceRequest serviceRequest = new ServiceRequest();
        serviceRequest.setCustomer(customer);
        serviceRequest.setArtisan(artisan);
        serviceRequest.setTitle(normalizeOptional(request.title()));
        serviceRequest.setDescription(request.description().trim());
        serviceRequest.setLocationCity(request.locationCity().trim());
        serviceRequest.setLocationArea(request.locationArea().trim());
        serviceRequest.setLocationDirections(normalizeOptional(request.locationDirections()));
        serviceRequest.setPreferredStartDate(request.preferredStartDate());
        serviceRequest.setPreferredEndDate(request.preferredEndDate());
        serviceRequest.setStatus(ServiceRequestStatus.NEW);

        return ServiceRequestResponse.from(serviceRequestRepository.saveAndFlush(serviceRequest));
    }

    @Transactional(readOnly = true)
    public ServiceRequestHistoryResponse getMyHistory(
            Authentication authentication,
            int page,
            int size) {
        PageRequest pageRequest = pageable(page, size);
        Customer customer = customerRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        Page<ServiceRequestResponse> results = serviceRequestRepository
                .findAllByCustomer_Id(
                        customer.getId(),
                        pageRequest)
                .map(ServiceRequestResponse::from);
        return ServiceRequestHistoryResponse.from(results);
    }

    @Transactional
    public ServiceRequestHistoryResponse getArtisanRequests(
            Authentication authentication,
            int page,
            int size) {
        Artisan artisan = findAuthenticatedArtisan(authentication);
        Page<ServiceRequest> requests = serviceRequestRepository
                .findAllByArtisan_Id(artisan.getId(), pageable(page, size));
        requests.getContent().stream()
                .filter(request -> request.getStatus() == ServiceRequestStatus.NEW)
                .forEach(request -> request.setStatus(ServiceRequestStatus.CONSULTED));

        return ServiceRequestHistoryResponse.from(requests.map(ServiceRequestResponse::from));
    }

    @Transactional
    public ServiceRequestResponse getArtisanRequest(Authentication authentication, UUID requestId) {
        ServiceRequest request = findArtisanRequest(authentication, requestId);
        markConsulted(request);
        return ServiceRequestResponse.from(request);
    }

    @Transactional
    public ServiceRequestResponse accept(Authentication authentication, UUID requestId) {
        ServiceRequest request = findArtisanRequest(authentication, requestId);
        requireStatus(request, ServiceRequestStatus.CONSULTED);
        request.setStatus(ServiceRequestStatus.ACCEPTED);
        return ServiceRequestResponse.from(request);
    }

    @Transactional
    public ServiceRequestResponse refuse(Authentication authentication, UUID requestId) {
        ServiceRequest request = findArtisanRequest(authentication, requestId);
        requireStatus(request, ServiceRequestStatus.CONSULTED);
        request.setStatus(ServiceRequestStatus.REFUSED);
        return ServiceRequestResponse.from(request);
    }

    @Transactional
    public ServiceRequestResponse close(Authentication authentication, UUID requestId) {
        ServiceRequest request = findArtisanRequest(authentication, requestId);
        requireStatus(request, ServiceRequestStatus.ACCEPTED);
        request.setStatus(ServiceRequestStatus.CLOSED);
        return ServiceRequestResponse.from(request);
    }

    @Transactional
    public ServiceRequestResponse cancelAsArtisan(Authentication authentication, UUID requestId) {
        ServiceRequest request = findArtisanRequest(authentication, requestId);
        cancel(request);
        return ServiceRequestResponse.from(request);
    }

    @Transactional
    public ServiceRequestResponse cancelAsCustomer(Authentication authentication, UUID requestId) {
        Customer customer = customerRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        ServiceRequest request = serviceRequestRepository
                .findByIdAndCustomer_Id(requestId, customer.getId())
                .orElseThrow(() -> notFound(REQUEST_NOT_FOUND));
        cancel(request);
        return ServiceRequestResponse.from(request);
    }

    private void validateDateRange(CreateServiceRequestRequest request) {
        if (request.preferredStartDate() != null
                && request.preferredEndDate() != null
                && request.preferredEndDate().isBefore(request.preferredStartDate())) {
            throw badRequest("Preferred end date must not be before preferred start date.");
        }
    }

    private PageRequest pageable(int page, int size) {
        if (page < 0) {
            throw badRequest("Page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("Page size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
        return PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt")
                        .and(Sort.by(Sort.Direction.DESC, "id")));
    }

    private Artisan findAuthenticatedArtisan(Authentication authentication) {
        return artisanRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private ServiceRequest findArtisanRequest(Authentication authentication, UUID requestId) {
        Artisan artisan = findAuthenticatedArtisan(authentication);
        return serviceRequestRepository.findByIdAndArtisan_Id(requestId, artisan.getId())
                .orElseThrow(() -> notFound(REQUEST_NOT_FOUND));
    }

    private void markConsulted(ServiceRequest request) {
        if (request.getStatus() == ServiceRequestStatus.NEW) {
            request.setStatus(ServiceRequestStatus.CONSULTED);
        }
    }

    private void requireStatus(ServiceRequest request, ServiceRequestStatus expectedStatus) {
        if (request.getStatus() != expectedStatus) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Service request must be " + expectedStatus + " before this action.");
        }
    }

    private void cancel(ServiceRequest request) {
        if (request.getStatus() != ServiceRequestStatus.NEW
                && request.getStatus() != ServiceRequestStatus.CONSULTED
                && request.getStatus() != ServiceRequestStatus.ACCEPTED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only active service requests can be cancelled.");
        }
        request.setStatus(ServiceRequestStatus.CANCELLED);
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
