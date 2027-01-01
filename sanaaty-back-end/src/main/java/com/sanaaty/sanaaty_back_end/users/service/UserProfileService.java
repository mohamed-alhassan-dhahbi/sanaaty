package com.sanaaty.sanaaty_back_end.users.service;

import java.util.Collection;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.service.EmailOtpService;
import com.sanaaty.sanaaty_back_end.users.dto.request.UpdateProfileRequest;
import com.sanaaty.sanaaty_back_end.users.dto.response.AdminPrivateResponse;
import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPrivateResponse;
import com.sanaaty.sanaaty_back_end.users.dto.response.CustomerPrivateResponse;
import com.sanaaty.sanaaty_back_end.users.dto.response.PrivateProfileResponse;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.entity.User;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class UserProfileService {

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final AdminRepository adminRepository;
    private final EmailOtpService emailOtpService;

    public UserProfileService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            EmailOtpService emailOtpService) {
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
        this.emailOtpService = emailOtpService;
    }

    @Transactional(readOnly = true)
    public PrivateProfileResponse getMyProfile(Authentication authentication) {
        AccountType accountType = accountType(authentication.getAuthorities());
        User account = loadCurrentAccount(accountType, authentication.getName());
        return toPrivateResponse(accountType, account);
    }

    @Transactional
    public PrivateProfileResponse updateMyProfile(Authentication authentication, UpdateProfileRequest request) {
        AccountType accountType = accountType(authentication.getAuthorities());
        User account = loadCurrentAccount(accountType, authentication.getName());

        if (accountType != AccountType.ARTISAN
                && (request.experienceYears() != null || request.description() != null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Artisan profile fields are only editable by artisans.");
        }

        boolean changed = false;
        if (request.firstName() != null && !request.firstName().equals(account.getFirstName())) {
            account.setFirstName(request.firstName());
            changed = true;
        }
        if (request.lastName() != null && !request.lastName().equals(account.getLastName())) {
            account.setLastName(request.lastName());
            changed = true;
        }
        if (request.phone() != null && !request.phone().equals(account.getPhone())) {
            ensurePhoneAvailable(accountType, account, request.phone());
            account.setPhone(request.phone());
            changed = true;
        }

        boolean emailChanged = request.email() != null && !request.email().equals(account.getEmail());
        if (emailChanged) {
            if (request.email().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email must not be blank.");
            }
            ensureEmailAvailable(accountType, account, request.email());
            account.setEmail(request.email());
            account.setEmailVerified(false);
            changed = true;
        }

        if (accountType == AccountType.ARTISAN) {
            Artisan artisan = (Artisan) account;
            if (request.experienceYears() != null
                    && !request.experienceYears().equals(artisan.getExperience())) {
                artisan.setExperience(request.experienceYears());
                changed = true;
            }
            if (request.description() != null
                    && !request.description().equals(artisan.getDescription())) {
                artisan.setDescription(request.description());
                changed = true;
            }
        }

        if (!changed) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No profile changes were provided.");
        }

        saveAccount(accountType, account);
        if (emailChanged && !emailOtpService.issue(
                account, accountType, EmailOtpPurpose.EMAIL_VERIFICATION)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Wait before requesting another email verification code.");
        }
        return toPrivateResponse(accountType, account);
    }

    @Transactional
    public void deactivateMyAccount(Authentication authentication) {
        AccountType accountType = accountType(authentication.getAuthorities());
        if (accountType == AccountType.ADMIN) {
            throw new AccessDeniedException("Administrators cannot deactivate their own accounts.");
        }

        User account = loadCurrentAccount(accountType, authentication.getName());
        account.setStatus(UserStatus.INACTIVE);
        saveAccount(accountType, account);
    }

    private AccountType accountType(Collection<? extends GrantedAuthority> authorities) {
        boolean admin = authorities.stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (admin) {
            return AccountType.ADMIN;
        }
        boolean artisan = authorities.stream().anyMatch(a -> a.getAuthority().equals("ROLE_ARTISAN"));
        if (artisan) {
            return AccountType.ARTISAN;
        }
        boolean customer = authorities.stream().anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"));
        if (customer) {
            return AccountType.CUSTOMER;
        }
        throw new AccessDeniedException("No supported account role is associated with this session.");
    }

    private User loadCurrentAccount(AccountType accountType, String identifier) {
        return switch (accountType) {
            case CUSTOMER -> customerRepository.findByIdentifier(identifier)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            case ARTISAN -> artisanRepository.findByIdentifier(identifier)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            case ADMIN -> adminRepository.findByIdentifier(identifier)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        };
    }

    private PrivateProfileResponse toPrivateResponse(AccountType accountType, User account) {
        return switch (accountType) {
            case CUSTOMER -> CustomerPrivateResponse.from((Customer) account);
            case ARTISAN -> ArtisanPrivateResponse.from((Artisan) account);
            case ADMIN -> AdminPrivateResponse.from((Admin) account);
        };
    }

    private void saveAccount(AccountType accountType, User account) {
        switch (accountType) {
            case CUSTOMER -> customerRepository.save((Customer) account);
            case ARTISAN -> artisanRepository.save((Artisan) account);
            case ADMIN -> adminRepository.save((Admin) account);
        }
    }

    private void ensureEmailAvailable(AccountType accountType, User account, String email) {
        boolean usedByAnotherAccount = customerRepository.findByEmail(email)
                .filter(existing -> !isCurrentAccount(AccountType.CUSTOMER, accountType, account, existing.getId()))
                .isPresent()
                || artisanRepository.findByEmail(email)
                .filter(existing -> !isCurrentAccount(AccountType.ARTISAN, accountType, account, existing.getId()))
                .isPresent()
                || adminRepository.findByEmail(email)
                .filter(existing -> !isCurrentAccount(AccountType.ADMIN, accountType, account, existing.getId()))
                .isPresent();
        if (usedByAnotherAccount) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already in use.");
        }
    }

    private void ensurePhoneAvailable(AccountType accountType, User account, String phone) {
        boolean usedByAnotherAccount = customerRepository.findByPhone(phone)
                .filter(existing -> !isCurrentAccount(AccountType.CUSTOMER, accountType, account, existing.getId()))
                .isPresent()
                || artisanRepository.findByPhone(phone)
                .filter(existing -> !isCurrentAccount(AccountType.ARTISAN, accountType, account, existing.getId()))
                .isPresent()
                || adminRepository.findByPhone(phone)
                .filter(existing -> !isCurrentAccount(AccountType.ADMIN, accountType, account, existing.getId()))
                .isPresent();
        if (usedByAnotherAccount) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Phone number is already in use.");
        }
    }

    private boolean isCurrentAccount(
            AccountType storedType,
            AccountType currentType,
            User account,
            UUID storedId) {
        return storedType == currentType && account.getId().equals(storedId);
    }
}
