package com.sanaaty.sanaaty_back_end.auth.security;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import org.springframework.security.core.userdetails.User;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final AdminRepository adminRepository;

    public CustomUserDetailsService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository) {

        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        List<UserDetails> matches = new ArrayList<>();

        customerRepository.findByPhone(email)
                .ifPresent(customer ->
                        matches.add(createUserDetails(
                                customer.getEmail(),
                                customer.getPasswordHash(),
                                customer.getStatus(),
                                "CUSTOMER"
                        ))
                );

        artisanRepository.findByPhone(email)
                .ifPresent(artisan ->
                        matches.add(createUserDetails(
                                artisan.getEmail(),
                                artisan.getPasswordHash(),
                                artisan.getStatus(),
                                "ARTISAN"
                        ))
                );

        adminRepository.findByPhone(email)
                .ifPresent(admin ->
                        matches.add(createUserDetails(
                                admin.getEmail(),
                                admin.getPasswordHash(),
                                admin.getStatus(),
                                "ADMIN"
                        ))
                );

        if (matches.isEmpty()) {
            throw new UsernameNotFoundException("Account not found");
        }

        if (matches.size() > 1) {
            throw new AuthenticationServiceException(
                    "Email is associated with multiple accounts"
            );
        }

        return matches.get(0);
    }

    private UserDetails createUserDetails(
            String phone,
            String passwordHash,
            UserStatus status,
            String role) {

        return User.withUsername(phone)
                .password(passwordHash)
                .roles(role)
                .disabled(status == UserStatus.INACTIVE)
                .accountLocked(
                        status == UserStatus.SUSPENDED
                        || status == UserStatus.BLOCKED
                )
                .build();
    }
}
