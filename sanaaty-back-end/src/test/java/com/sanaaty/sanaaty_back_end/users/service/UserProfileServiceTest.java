package com.sanaaty.sanaaty_back_end.users.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.service.EmailOtpService;
import com.sanaaty.sanaaty_back_end.users.dto.request.UpdateProfileRequest;
import com.sanaaty.sanaaty_back_end.users.dto.response.CustomerPrivateResponse;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

class UserProfileServiceTest {

    private CustomerRepository customerRepository;
    private ArtisanRepository artisanRepository;
    private AdminRepository adminRepository;
    private EmailOtpService emailOtpService;
    private UserProfileService service;
    private Customer customer;
    private Authentication customerAuthentication;

    @BeforeEach
    void setUp() {
        customerRepository = mock(CustomerRepository.class);
        artisanRepository = mock(ArtisanRepository.class);
        adminRepository = mock(AdminRepository.class);
        emailOtpService = mock(EmailOtpService.class);
        service = new UserProfileService(
                customerRepository, artisanRepository, adminRepository, emailOtpService);

        customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setFirstName("Customer");
        customer.setLastName("Example");
        customer.setEmail("customer@example.test");
        customer.setEmailVerified(true);
        customer.setPhone("+21612345678");
        customer.setStatus(UserStatus.ACTIVE);
        when(customerRepository.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));

        customerAuthentication = authentication(customer.getPhone(), "CUSTOMER");
    }

    @Test
    void returnsPrivateProfileForAuthenticatedAccount() {
        Object profile = service.getMyProfile(customerAuthentication);

        CustomerPrivateResponse response = assertInstanceOf(CustomerPrivateResponse.class, profile);
        assertEquals(customer.getId(), response.id());
        assertEquals(customer.getEmail(), response.email());
        assertTrue(response.emailVerified());
    }

    @Test
    void changingEmailRequiresReverificationAndSendsOtp() {
        when(emailOtpService.issue(customer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION))
                .thenReturn(true);

        service.updateMyProfile(customerAuthentication, new UpdateProfileRequest(
                null, null, "new@example.test", null, null, null));

        assertEquals("new@example.test", customer.getEmail());
        assertFalse(customer.isEmailVerified());
        verify(customerRepository).save(customer);
        verify(emailOtpService).issue(
                customer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION);
    }

    @Test
    void emailChangeHonorsOtpResendCooldown() {
        when(emailOtpService.issue(customer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION))
                .thenReturn(false);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.updateMyProfile(customerAuthentication, new UpdateProfileRequest(
                        null, null, "new@example.test", null, null, null)));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exception.getStatusCode());
    }

    @Test
    void rejectsEmailAlreadyOwnedByAnotherAccountType() {
        Artisan existingArtisan = new Artisan();
        existingArtisan.setId(UUID.randomUUID());
        when(artisanRepository.findByEmail("artisan@example.test")).thenReturn(Optional.of(existingArtisan));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.updateMyProfile(customerAuthentication, new UpdateProfileRequest(
                        null, null, "artisan@example.test", null, null, null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals("customer@example.test", customer.getEmail());
        verify(customerRepository, never()).save(customer);
    }

    @Test
    void customerCannotChangeArtisanOnlyFields() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.updateMyProfile(customerAuthentication, new UpdateProfileRequest(
                        null, null, null, null, 5, "Description")));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(customerRepository, never()).save(customer);
    }

    @Test
    void deactivationPreservesAccountAndDisablesIt() {
        service.deactivateMyAccount(customerAuthentication);

        assertEquals(UserStatus.INACTIVE, customer.getStatus());
        verify(customerRepository).save(customer);
    }

    @Test
    void administratorCannotDeactivateItsOwnAccount() {
        Authentication adminAuthentication = authentication("+21698765432", "ADMIN");

        assertThrows(AccessDeniedException.class,
                () -> service.deactivateMyAccount(adminAuthentication));

        verify(adminRepository, never()).save(org.mockito.ArgumentMatchers.any(Admin.class));
    }

    private Authentication authentication(String phone, String role) {
        return new UsernamePasswordAuthenticationToken(
                phone,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role)));
    }
}
