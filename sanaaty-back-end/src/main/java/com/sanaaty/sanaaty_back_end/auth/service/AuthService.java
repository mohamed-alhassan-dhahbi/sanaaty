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
import com.sanaaty.sanaaty_back_end.notifications.enums.NotificationType;
import com.sanaaty.sanaaty_back_end.notifications.service.NotificationService;
import com.sanaaty.sanaaty_back_end.users.entity.User;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanProfileRequest;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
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
    private final ArtisanProfileService artisanProfileService;
    private final NotificationService notificationService;

    public AuthService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService,
            EmailOtpService emailOtpService,
            LoginRateLimiter loginRateLimiter,
            ArtisanProfileService artisanProfileService) {
        this(customerRepository, artisanRepository, adminRepository, passwordEncoder,
                jwtService, authenticationManager, userDetailsService, emailOtpService,
                loginRateLimiter, artisanProfileService, null);
    }

    @Autowired
    public AuthService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService,
            EmailOtpService emailOtpService,
            LoginRateLimiter loginRateLimiter,
            ArtisanProfileService artisanProfileService,
            NotificationService notificationService) {
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.emailOtpService = emailOtpService;
        this.loginRateLimiter = loginRateLimiter;
        this.artisanProfileService = artisanProfileService;
        this.notificationService = notificationService;
    }

    @Transactional
    public AuthOperationResponse registerCustomer(CustomerRegistrationRequest request) {
        String email = normalizeBlank(request.email());
        String phone = normalizeBlank(request.phone());
        if (email == null && phone == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "L'adresse e-mail ou le numéro de téléphone est obligatoire.");
        }

        Optional<Customer> existingCustomer = findExistingCustomer(email, phone);
        if (existingCustomer.isPresent()) {
            sendExistingAccountNoticeWithoutEnumeration(existingCustomer.get());
            return new AuthOperationResponse(
                    email != null
                            ? REGISTRATION_ACCEPTED_MESSAGE
                            : "Compte créé avec succès. Vous pouvez maintenant vous connecter.");
        }

        Customer customer = new Customer();
        customer.setFirstName(request.firstName());
        customer.setLastName(request.lastName());
        customer.setEmail(email);
        customer.setEmailVerified(email == null);
        customer.setPhone(phone);
        customer.setPasswordHash(passwordEncoder.encode(request.password()));

        Customer savedCustomer = customerRepository.save(customer);
        if (email != null) {
            emailOtpService.issue(savedCustomer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION);
            return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
        }
        return new AuthOperationResponse(
                "Compte créé avec succès. Vous pouvez maintenant vous connecter avec votre numéro de téléphone.");
    }

    @Transactional
    public AuthOperationResponse registerArtisan(ArtisanRegistrationRequest request) {
        String email = normalizeBlank(request.email());
        String phone = normalizeBlank(request.phone());
        if (email == null && phone == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "L'adresse e-mail ou le numéro de téléphone est obligatoire.");
        }

        Optional<Artisan> existingArtisan = findExistingArtisan(email, phone);
        if (existingArtisan.isPresent()) {
            sendExistingAccountNoticeWithoutEnumeration(existingArtisan.get());
            return new AuthOperationResponse(
                    email != null
                            ? REGISTRATION_ACCEPTED_MESSAGE
                            : "Compte artisan créé avec succès. Il est en attente de validation par un administrateur.");
        }

        Artisan artisan = new Artisan();
        artisan.setFirstName(request.firstName());
        artisan.setLastName(request.lastName());
        artisan.setEmail(email);
        artisan.setEmailVerified(email == null);
        artisan.setPhone(phone);
        artisan.setPasswordHash(passwordEncoder.encode(request.password()));
        artisan.setDescription(request.description());
        artisan.setExperience(request.experience());

        if (request.tradeId() != null) {
            artisanProfileService.applyProfileDetails(
                    artisan,
                    new ArtisanProfileRequest(
                            request.tradeId(),
                            request.specialtyIds() != null ? request.specialtyIds() : List.of(),
                            request.services() != null ? request.services() : List.of(),
                            request.serviceAreas() != null ? request.serviceAreas() : List.of(),
                            request.openingHours() != null ? request.openingHours() : List.of(),
                            request.latitude(),
                            request.longitude()));
        } else if (hasProfileDetailsWithoutTrade(request)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Le métier est obligatoire.");
        }

        Artisan savedArtisan = artisanRepository.save(artisan);
        if (notificationService != null) {
            notificationService.notifyAllAdmins(
                    NotificationType.ADMIN_NEW_ARTISAN,
                    "Nouvel artisan inscrit",
                    "L'artisan " + savedArtisan.getFirstName() + " " + savedArtisan.getLastName()
                            + " est en attente de validation.",
                    "ARTISAN",
                    savedArtisan.getId());
        }
        if (email != null) {
            emailOtpService.issue(savedArtisan, AccountType.ARTISAN, EmailOtpPurpose.EMAIL_VERIFICATION);
            return new AuthOperationResponse(REGISTRATION_ACCEPTED_MESSAGE);
        }
        return new AuthOperationResponse(
                "Compte artisan créé avec succès. Il est en attente de validation par un administrateur.");
    }

    private boolean hasProfileDetailsWithoutTrade(ArtisanRegistrationRequest request) {
        return (request.specialtyIds() != null && !request.specialtyIds().isEmpty())
                || (request.services() != null && !request.services().isEmpty())
                || (request.serviceAreas() != null && !request.serviceAreas().isEmpty())
                || (request.openingHours() != null && !request.openingHours().isEmpty())
                || request.latitude() != null
                || request.longitude() != null;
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
        if (request.accountType() == AccountType.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La réinitialisation du mot de passe administrateur n'est pas autorisée.");
        }
        findAccount(request.accountType(), request.email())
                .filter(User::isEmailVerified)
                .ifPresent(account -> sendWithoutEnumeration(
                        account, request.accountType(), EmailOtpPurpose.PASSWORD_RESET));
    }

    @Transactional
    public boolean resetPassword(ResetPasswordRequest request) {
        if (request.accountType() == AccountType.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La réinitialisation du mot de passe administrateur n'est pas autorisée.");
        }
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
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.identifier(), request.password())
            );
        } catch (DisabledException exception) {
            Optional<Artisan> pendingArtisan = artisanRepository.findByPhone(request.identifier())
                    .or(() -> artisanRepository.findByEmail(request.identifier()))
                    .filter(artisan -> artisan.isEmailVerified() && artisan.getStatus() != UserStatus.INACTIVE);
            if (pendingArtisan.isPresent()) {
                VerificationStatus status = pendingArtisan.get().getVerified();
                if (status == VerificationStatus.PENDING) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN,
                            "Votre compte artisan est en attente de validation par un administrateur.");
                }
                if (status == VerificationStatus.REJECTED) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN,
                            "Votre compte artisan a été refusé par un administrateur.");
                }
            }
            throw exception;
        }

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
        if (account.getEmail() == null || account.getEmail().isBlank()) {
            return;
        }
        try {
            emailOtpService.sendExistingAccountAttemptNotice(account);
        } catch (MailException exception) {
            LOGGER.error("Existing account notice email delivery failed ({})",
                    exception.getClass().getSimpleName());
        }
    }

    private String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Optional<Customer> findExistingCustomer(String email, String phone) {
        if (email != null) {
            Optional<Customer> byEmail = customerRepository.findByEmail(email);
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }
        if (phone != null) {
            return customerRepository.findByPhone(phone);
        }
        return Optional.empty();
    }

    private Optional<Artisan> findExistingArtisan(String email, String phone) {
        if (email != null) {
            Optional<Artisan> byEmail = artisanRepository.findByEmail(email);
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }
        if (phone != null) {
            return artisanRepository.findByPhone(phone);
        }
        return Optional.empty();
    }

}
