package com.sanaaty.sanaaty_back_end.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.auth.dto.request.CustomerRegistrationRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.LoginRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.ResetPasswordRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.VerifyEmailRequest;
import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

class AuthServiceEmailFlowTest {

    private CustomerRepository customerRepository;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private EmailOtpService emailOtpService;
    private AuthenticationManager authenticationManager;
    private UserDetailsService userDetailsService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        customerRepository = mock(CustomerRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        emailOtpService = mock(EmailOtpService.class);
        authenticationManager = mock(AuthenticationManager.class);
        userDetailsService = mock(UserDetailsService.class);
        authService = new AuthService(
                customerRepository,
                mock(ArtisanRepository.class),
                mock(AdminRepository.class),
                passwordEncoder,
                jwtService,
                authenticationManager,
                userDetailsService,
                emailOtpService,
                new LoginRateLimiter(5, Duration.ofSeconds(60), Clock.systemUTC()));
    }

    @Test
    void registrationWithExistingAccountSendsNoticeWithoutEnumeration() {
        Customer existingCustomer = verifiedAccount(true);
        when(customerRepository.findByEmail("customer@example.test")).thenReturn(Optional.of(existingCustomer));

        var response = authService.registerCustomer(new CustomerRegistrationRequest(
                "Test", "Customer", "customer@example.test", "12345678", "password123"));

        assertEquals("Un code de vérification a été envoyé par e-mail.", response.message());
        verify(customerRepository, never()).save(any(Customer.class));
        verify(emailOtpService).sendExistingAccountAttemptNotice(existingCustomer);
        verify(emailOtpService, never()).issue(any(), any(), any());
        verifyNoInteractions(jwtService, passwordEncoder);
    }

    @Test
    void loginRejectsSixthAttemptWithinOneMinuteForSameUser() {
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("Invalid credentials"));

        for (int i = 0; i < 5; i++) {
            assertThrows(BadCredentialsException.class,
                    () -> authService.login(new LoginRequest("customer@example.test", "wrong-password")));
        }

        ResponseStatusException rateLimited = assertThrows(ResponseStatusException.class,
                () -> authService.login(new LoginRequest("customer@example.test", "wrong-password")));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, rateLimited.getStatusCode());

        assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest("other@example.test", "wrong-password")));
    }

    @Test
    void invalidCredentialsAreRejectedBeforeIssuingAnAccessToken() {
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("Invalid credentials"));

        assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest("customer@example.test", "wrong-password")));

        verify(authenticationManager).authenticate(any(Authentication.class));
        verifyNoInteractions(userDetailsService, jwtService);
    }

    @Test
    void registrationLeavesCustomerUnverifiedAndDoesNotIssueJwt() {
        CustomerRegistrationRequest request = new CustomerRegistrationRequest(
                "Test", "Customer", "customer@example.test", "12345678", "password123");
        when(customerRepository.save(any(Customer.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordEncoder.encode(request.password())).thenReturn("encoded-password");

        authService.registerCustomer(request);

        var savedCustomer = org.mockito.ArgumentCaptor.forClass(Customer.class);
        verify(customerRepository).save(savedCustomer.capture());
        assertFalse(savedCustomer.getValue().isEmailVerified());
        verify(emailOtpService).issue(
                savedCustomer.getValue(), AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION);
        verify(jwtService, never()).generateAccessToken(any());
    }

    @Test
    void validVerificationCodeMarksCustomerEmailVerified() {
        Customer customer = verifiedAccount(false);
        when(customerRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));
        when(emailOtpService.consume(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.EMAIL_VERIFICATION, "12345678"))
                .thenReturn(true);

        assertTrue(authService.verifyEmail(
                new VerifyEmailRequest(AccountType.CUSTOMER, customer.getEmail(), "12345678")));

        assertTrue(customer.isEmailVerified());
        verify(customerRepository).save(customer);
    }

    @Test
    void validPasswordResetCodeStoresEncodedNewPassword() {
        Customer customer = verifiedAccount(true);
        when(customerRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));
        when(emailOtpService.consume(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.PASSWORD_RESET, "12345678"))
                .thenReturn(true);
        when(passwordEncoder.encode("new-password")).thenReturn("new-encoded-password");

        assertTrue(authService.resetPassword(new ResetPasswordRequest(
                AccountType.CUSTOMER, customer.getEmail(), "12345678", "new-password")));

        assertEquals("new-encoded-password", customer.getPasswordHash());
        verify(customerRepository).save(customer);
    }

    @Test
    void unverifiedCustomerCannotResetPassword() {
        Customer customer = verifiedAccount(false);
        when(customerRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));

        assertFalse(authService.resetPassword(new ResetPasswordRequest(
                AccountType.CUSTOMER, customer.getEmail(), "12345678", "new-password")));

        verify(emailOtpService, never()).consume(
                eq(AccountType.CUSTOMER), eq(customer.getId()), eq(EmailOtpPurpose.PASSWORD_RESET), any());
        verify(customerRepository, never()).save(any(Customer.class));
    }

    private Customer verifiedAccount(boolean emailVerified) {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setEmail("customer@example.test");
        customer.setEmailVerified(emailVerified);
        customer.setPasswordHash("old-encoded-password");
        return customer;
    }
}
