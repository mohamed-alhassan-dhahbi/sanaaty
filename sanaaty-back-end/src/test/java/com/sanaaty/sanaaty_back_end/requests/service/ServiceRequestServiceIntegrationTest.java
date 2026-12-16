package com.sanaaty.sanaaty_back_end.requests.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.requests.dto.request.CreateServiceRequestRequest;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestHistoryResponse;
import com.sanaaty.sanaaty_back_end.requests.dto.response.ServiceRequestResponse;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;
import com.sanaaty.sanaaty_back_end.requests.repository.ServiceRequestRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@SpringBootTest
@Transactional
class ServiceRequestServiceIntegrationTest {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ArtisanRepository artisanRepository;

    @Autowired
    private ServiceRequestRepository serviceRequestRepository;

    @Autowired
    private ServiceRequestService serviceRequestService;

    @Test
    void createsRequestForCurrentCustomerWithPrivateLocationAndNewStatus() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        CreateServiceRequestRequest request = request(
                artisan.getId(),
                "Bathroom repair",
                "Repair a leaking tap.",
                LocalDate.of(2027, 1, 10),
                LocalDate.of(2027, 1, 12));
        request = new CreateServiceRequestRequest(
                request.artisanId(),
                request.title(),
                request.description(),
                request.locationCity(),
                request.locationArea(),
                "Building 4, call on arrival",
                request.preferredStartDate(),
                request.preferredEndDate());

        ServiceRequestResponse response = serviceRequestService.create(authentication(customer), request);

        assertEquals(artisan.getId(), response.artisanId());
        assertEquals(ServiceRequestStatus.NEW, response.status());
        assertEquals("Tunis", response.locationCity());
        assertEquals("Building 4, call on arrival", response.locationDirections());
        assertEquals(LocalDate.of(2027, 1, 10), response.preferredStartDate());
        assertEquals(LocalDate.of(2027, 1, 12), response.preferredEndDate());
    }

    @Test
    void customerHistoryContainsOnlyTheirRequestsAndSupportsPagination() {
        Customer owner = createCustomer();
        Customer otherCustomer = createCustomer();
        Artisan artisan = createArtisan();
        ServiceRequestResponse firstRequest = serviceRequestService.create(
                authentication(owner),
                request(artisan.getId(), "First", "First request", null, null));
        ServiceRequestResponse secondRequest = serviceRequestService.create(
                authentication(owner),
                request(artisan.getId(), "Second", "Second request", null, null));
        serviceRequestService.create(
                authentication(otherCustomer),
                request(artisan.getId(), "Other", "Other customer's request", null, null));

        ServiceRequestHistoryResponse firstPage =
                serviceRequestService.getMyHistory(authentication(owner), 0, 1);
        ServiceRequestHistoryResponse secondPage =
                serviceRequestService.getMyHistory(authentication(owner), 1, 1);
        Set<UUID> historyIds = new HashSet<>();
        historyIds.add(firstPage.content().get(0).id());
        historyIds.add(secondPage.content().get(0).id());

        assertEquals(2, firstPage.totalElements());
        assertEquals(2, firstPage.totalPages());
        assertTrue(firstPage.hasNext());
        assertEquals(Set.of(firstRequest.id(), secondRequest.id()), historyIds);
        assertEquals(ServiceRequestStatus.NEW, firstPage.content().get(0).status());
    }

    @Test
    void rejectsInvalidDateRangeWithoutSavingRequest() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        long existingRequests = serviceRequestRepository.count();
        CreateServiceRequestRequest request = request(
                artisan.getId(),
                null,
                "Schedule a repair.",
                LocalDate.of(2027, 2, 12),
                LocalDate.of(2027, 2, 10));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.create(authentication(customer), request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals(existingRequests, serviceRequestRepository.count());
    }

    @Test
    void rejectsRequestsToInactiveArtisans() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        artisan.setStatus(UserStatus.INACTIVE);
        artisanRepository.saveAndFlush(artisan);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.create(
                        authentication(customer),
                        request(artisan.getId(), null, "Repair request", null, null)));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void artisanReadsOnlyOwnRequestsAndFirstReadMarksThemConsulted() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        Artisan otherArtisan = createArtisan();
        ServiceRequestResponse ownRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Own request", "For this artisan", null, null));
        serviceRequestService.create(
                authentication(customer),
                request(otherArtisan.getId(), "Other request", "For another artisan", null, null));

        ServiceRequestHistoryResponse requests =
                serviceRequestService.getArtisanRequests(authentication(artisan), 0, 20);

        assertEquals(1, requests.totalElements());
        assertEquals(ownRequest.id(), requests.content().get(0).id());
        assertEquals(ServiceRequestStatus.CONSULTED, requests.content().get(0).status());
        assertEquals(
                ServiceRequestStatus.CONSULTED,
                serviceRequestService.getArtisanRequest(authentication(artisan), ownRequest.id()).status());
    }

    @Test
    void artisanCanAcceptThenCloseOrRefuseConsultedRequests() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        ServiceRequestResponse acceptedRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Accepted", "Accepted request", null, null));
        ServiceRequestResponse refusedRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Refused", "Refused request", null, null));

        ResponseStatusException prematureAcceptance = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.accept(authentication(artisan), acceptedRequest.id()));
        assertEquals(HttpStatus.CONFLICT, prematureAcceptance.getStatusCode());

        serviceRequestService.getArtisanRequest(authentication(artisan), acceptedRequest.id());
        serviceRequestService.getArtisanRequest(authentication(artisan), refusedRequest.id());

        assertEquals(
                ServiceRequestStatus.ACCEPTED,
                serviceRequestService.accept(authentication(artisan), acceptedRequest.id()).status());
        assertEquals(
                ServiceRequestStatus.CLOSED,
                serviceRequestService.close(authentication(artisan), acceptedRequest.id()).status());
        assertEquals(
                ServiceRequestStatus.REFUSED,
                serviceRequestService.refuse(authentication(artisan), refusedRequest.id()).status());

        ResponseStatusException closedRequestCannotBeCancelled = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.cancelAsArtisan(authentication(artisan), acceptedRequest.id()));
        assertEquals(HttpStatus.CONFLICT, closedRequestCannotBeCancelled.getStatusCode());
    }

    @Test
    void refusedAndCancelledRequestsRejectFurtherTransitions() {
        Customer customer = createCustomer();
        Artisan artisan = createArtisan();
        ServiceRequestResponse refusedRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Refused", "Refused request", null, null));
        ServiceRequestResponse cancelledRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Cancelled", "Cancelled request", null, null));

        ResponseStatusException prematureRefusal = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.refuse(authentication(artisan), refusedRequest.id()));
        assertEquals(HttpStatus.CONFLICT, prematureRefusal.getStatusCode());

        serviceRequestService.getArtisanRequest(authentication(artisan), refusedRequest.id());
        serviceRequestService.refuse(authentication(artisan), refusedRequest.id());
        serviceRequestService.cancelAsCustomer(authentication(customer), cancelledRequest.id());

        ResponseStatusException refusedCannotBeAccepted = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.accept(authentication(artisan), refusedRequest.id()));
        ResponseStatusException refusedCannotBeCancelled = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.cancelAsArtisan(authentication(artisan), refusedRequest.id()));
        ResponseStatusException cancelledCannotBeClosed = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.close(authentication(artisan), cancelledRequest.id()));

        assertEquals(HttpStatus.CONFLICT, refusedCannotBeAccepted.getStatusCode());
        assertEquals(HttpStatus.CONFLICT, refusedCannotBeCancelled.getStatusCode());
        assertEquals(HttpStatus.CONFLICT, cancelledCannotBeClosed.getStatusCode());
    }

    @Test
    void customerAndArtisanCanCancelOnlyTheirOwnActiveRequests() {
        Customer customer = createCustomer();
        Customer otherCustomer = createCustomer();
        Artisan artisan = createArtisan();
        Artisan otherArtisan = createArtisan();
        ServiceRequestResponse customerRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Customer cancellation", "Active request", null, null));
        ServiceRequestResponse artisanRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Artisan cancellation", "Active request", null, null));
        ServiceRequestResponse acceptedRequest = serviceRequestService.create(
                authentication(customer),
                request(artisan.getId(), "Accepted cancellation", "Accepted request", null, null));

        ResponseStatusException wrongCustomer = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.cancelAsCustomer(authentication(otherCustomer), customerRequest.id()));
        ResponseStatusException wrongArtisan = assertThrows(
                ResponseStatusException.class,
                () -> serviceRequestService.cancelAsArtisan(authentication(otherArtisan), customerRequest.id()));
        assertEquals(HttpStatus.NOT_FOUND, wrongCustomer.getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, wrongArtisan.getStatusCode());

        assertEquals(
                ServiceRequestStatus.CANCELLED,
                serviceRequestService.cancelAsCustomer(authentication(customer), customerRequest.id()).status());
        serviceRequestService.getArtisanRequest(authentication(artisan), artisanRequest.id());
        assertEquals(
                ServiceRequestStatus.CANCELLED,
                serviceRequestService.cancelAsArtisan(authentication(artisan), artisanRequest.id()).status());
        serviceRequestService.getArtisanRequest(authentication(artisan), acceptedRequest.id());
        serviceRequestService.accept(authentication(artisan), acceptedRequest.id());
        assertEquals(
                ServiceRequestStatus.CANCELLED,
                serviceRequestService.cancelAsCustomer(authentication(customer), acceptedRequest.id()).status());
    }

    private Customer createCustomer() {
        Customer customer = new Customer();
        customer.setFirstName("Customer");
        customer.setLastName(UUID.randomUUID().toString().substring(0, 8));
        customer.setPhone(uniquePhone());
        customer.setPasswordHash("encoded-test-password");
        return customerRepository.saveAndFlush(customer);
    }

    private Artisan createArtisan() {
        Artisan artisan = new Artisan();
        artisan.setFirstName("Artisan");
        artisan.setLastName(UUID.randomUUID().toString().substring(0, 8));
        artisan.setPhone(uniquePhone());
        artisan.setPasswordHash("encoded-test-password");
        artisan.setStatus(UserStatus.ACTIVE);
        return artisanRepository.saveAndFlush(artisan);
    }

    private String uniquePhone() {
        return "+216" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private Authentication authentication(Customer customer) {
        return new UsernamePasswordAuthenticationToken(customer.getPhone(), "unused");
    }

    private Authentication authentication(Artisan artisan) {
        return new UsernamePasswordAuthenticationToken(artisan.getPhone(), "unused");
    }

    private CreateServiceRequestRequest request(
            UUID artisanId,
            String title,
            String description,
            LocalDate preferredStartDate,
            LocalDate preferredEndDate) {
        return new CreateServiceRequestRequest(
                artisanId,
                title,
                description,
                "Tunis",
                "La Marsa",
                null,
                preferredStartDate,
                preferredEndDate);
    }
}
