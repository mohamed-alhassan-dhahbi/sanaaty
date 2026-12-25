package com.sanaaty.sanaaty_back_end.auth.service;

import com.sanaaty.sanaaty_back_end.auth.dto.request.ArtisanRegistrationRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.CustomerRegistrationRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.EmailAddressRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.LoginRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.ResetPasswordRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.VerifyEmailRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.response.AuthOperationResponse;
import com.sanaaty.sanaaty_back_end.auth.dto.response.AuthResponse;
import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.users.entity.User;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class AuthService {

    private static final Logger LOGGER = LoggerFactory.getLogger(AuthService.class);
    private static final String REGISTRATION_ACCEPTED_MESSAGE =
            "Un code de vérification a été envoyé par e-mail.";

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final EmailOtpService emailOtpService;
    private final LoginRateLimiter loginRateLimiter;

    public AuthService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService,
            EmailOtpService emailOtpService,
            LoginRateLimiter loginRateLimiter) {
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.emailOtpService = emailOtpService;
        this.loginRateLimiter = loginRateLimiter;
    }

    @Transactional
    public AuthOperationResponse registerCustomer(CustomerRegistrationRequest request) {
        Optional<Customer> existingCustomer = customerRepository.findByEmail(request.email())
                .or(() -> customerRepository.findByPhone(request.phone()));
        if (existingCustomer.isPresent()) {
            sendExistingAccountNoticeWithoutEnumeration(existingCustomer.get());
            return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
        }

        Customer customer = new Customer();
        customer.setFirstName(request.firstName());
        customer.setLastName(request.lastName());
        customer.setEmail(request.email());
        customer.setEmailVerified(false);
        customer.setPhone(request.phone());
        customer.setPasswordHash(passwordEncoder.encode(request.password()));

        Customer savedCustomer = customerRepository.save(customer);
        emailOtpService.issue(savedCustomer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION);
        return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
    }

    @Transactional
    public AuthOperationResponse registerArtisan(ArtisanRegistrationRequest request) {
        Optional<Artisan> existingArtisan = artisanRepository.findByEmail(request.email())
                .or(() -> artisanRepository.findByPhone(request.phone()));
        if (existingArtisan.isPresent()) {
            sendExistingAccountNoticeWithoutEnumeration(existingArtisan.get());
            return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
        }

        Artisan artisan = new Artisan();
        artisan.setFirstName(request.firstName());
        artisan.setLastName(request.lastName());
        artisan.setEmail(request.email());
        artisan.setEmailVerified(false);
        artisan.setPhone(request.phone());
        artisan.setPasswordHash(passwordEncoder.encode(request.password()));
        artisan.setDescription(request.description());
        artisan.setExperience(request.experience());

        Artisan savedArtisan = artisanRepository.save(artisan);
        emailOtpService.issue(savedArtisan, AccountType.ARTISAN, EmailOtpPurpose.EMAIL_VERIFICATION);
        return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
    }

    @Transactional
    public boolean verifyEmail(VerifyEmailRequest request) {
        Optional<User> account = findAccount(request.accountType(), request.email());
        if (account.isEmpty() || account.get().isEmailVerified()) {
            return false;
        }

        User user = account.get();
        if (!emailOtpService.consume(
                request.accountType(), user.getId(), EmailOtpPurpose.EMAIL_VERIFICATION, request.code())) {
            return false;
        }

        user.setEmailVerified(true);
        saveAccount(request.accountType(), user);
        return true;
    }

    @Transactional
    public void resendEmailVerification(EmailAddressRequest request) {
        findAccount(request.accountType(), request.email())
                .filter(account -> !account.isEmailVerified())
                .ifPresent(account -> sendWithoutEnumeration(
                        account, request.accountType(), EmailOtpPurpose.EMAIL_VERIFICATION));
    }

    @Transactional
    public void requestPasswordReset(EmailAddressRequest request) {
        findAccount(request.accountType(), request.email())
                .filter(User::isEmailVerified)
                .ifPresent(account -> sendWithoutEnumeration(
                        account, request.accountType(), EmailOtpPurpose.PASSWORD_RESET));
    }

    @Transactional
    public boolean resetPassword(ResetPasswordRequest request) {
        Optional<User> account = findAccount(request.accountType(), request.email());
        if (account.isEmpty() || !account.get().isEmailVerified()) {
            return false;
        }

        User user = account.get();
        if (!emailOtpService.consume(
                request.accountType(), user.getId(), EmailOtpPurpose.PASSWORD_RESET, request.code())) {
            return false;
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        saveAccount(request.accountType(), user);
        return true;
    }

    public AuthResponse login(LoginRequest request) {
        loginRateLimiter.checkAndRecord(request.identifier());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.identifier(), request.password())
        );

        UserDetails userDetails = userDetailsService.loadUserByUsername(request.identifier());
        String token = jwtService.generateAccessToken(userDetails);

        // Find the user to return details
        String identifier = request.identifier();

        Optional<Customer> customer = customerRepository.findByPhone(identifier)
                .or(() -> customerRepository.findByEmail(identifier));
        if (customer.isPresent()) {
            return buildAuthResponse(customer.get().getId(), customer.get().getFirstName(), customer.get().getLastName(), customer.get().getPhone(), "CUSTOMER", token);
        }

        Optional<Artisan> artisan = artisanRepository.findByPhone(identifier)
                .or(() -> artisanRepository.findByEmail(identifier));
        if (artisan.isPresent()) {
            return buildAuthResponse(artisan.get().getId(), artisan.get().getFirstName(), artisan.get().getLastName(), artisan.get().getPhone(), "ARTISAN", token);
        }

        Optional<Admin> admin = adminRepository.findByPhone(identifier)
                .or(() -> adminRepository.findByEmail(identifier));
        if (admin.isPresent()) {
            return buildAuthResponse(admin.get().getId(), admin.get().getFirstName(), admin.get().getLastName(), admin.get().getPhone(), "ADMIN", token);
        }

        throw new RuntimeException("User not found after authentication");
    }

    private AuthResponse buildAuthResponse(java.util.UUID id, String firstName, String lastName, String phone, String role, String token) {
        return new AuthResponse(id, firstName, lastName, phone, role, token, null, "Bearer");
    }

    private Optional<User> findAccount(AccountType accountType, String email) {
        return switch (accountType) {
            case CUSTOMER -> customerRepository.findByEmail(email).map(user -> (User) user);
            case ARTISAN -> artisanRepository.findByEmail(email).map(user -> (User) user);
            case ADMIN -> adminRepository.findByEmail(email).map(user -> (User) user);
        };
    }

    private void saveAccount(AccountType accountType, User user) {
        switch (accountType) {
            case CUSTOMER -> customerRepository.save((Customer) user);
            case ARTISAN -> artisanRepository.save((Artisan) user);
            case ADMIN -> adminRepository.save((Admin) user);
        }
    }

    private void sendWithoutEnumeration(User account, AccountType accountType, EmailOtpPurpose purpose) {
        try {
            emailOtpService.issue(account, accountType, purpose);
        } catch (MailException exception) {
            emailOtpService.discard(accountType, account.getId(), purpose);
            LOGGER.error("Authentication OTP email delivery failed ({})",
                    exception.getClass().getSimpleName());
        }
    }

    private void sendExistingAccountNoticeWithoutEnumeration(User account) {
        try {
            emailOtpService.sendExistingAccountAttemptNotice(account);
        } catch (MailException exception) {
            LOGGER.error("Existing account notice email delivery failed ({})",
                    exception.getClass().getSimpleName());
        }
    }

}
