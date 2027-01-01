package com.sanaaty.sanaaty_back_end.auth.security;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final AdminRepository adminRepository;
    private final ShopRepository shopRepository;

    public CustomUserDetailsService(
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            ShopRepository shopRepository) {

        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
        this.shopRepository = shopRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier)
            throws UsernameNotFoundException {

        List<UserDetails> matches = new ArrayList<>();

        // Try find by phone first
        customerRepository.findByPhone(identifier)
                .ifPresent(customer ->
                        matches.add(createUserDetails(
                                principalOf(customer.getPhone(), customer.getEmail()),
                                customer.getPasswordHash(),
                                customer.getStatus(),
                                customer.isEmailVerified(),
                                true,
                                "CUSTOMER",
                                hasShop(customer.getId())
                        ))
                );

        artisanRepository.findByPhone(identifier)
                .ifPresent(artisan ->
                        matches.add(createUserDetails(
                                principalOf(artisan.getPhone(), artisan.getEmail()),
                                artisan.getPasswordHash(),
                                artisan.getStatus(),
                                artisan.isEmailVerified(),
                                artisan.getVerified() == VerificationStatus.APPROVED,
                                "ARTISAN",
                                hasArtisanShop(artisan.getId())
                        ))
                );

        adminRepository.findByPhone(identifier)
                .ifPresent(admin ->
                        matches.add(createUserDetails(
                                principalOf(admin.getPhone(), admin.getEmail()),
                                admin.getPasswordHash(),
                                admin.getStatus(),
                                admin.isEmailVerified(),
                                true,
                                "ADMIN",
                                false
                        ))
                );

        // If not found by phone, try find by email
        if (matches.isEmpty()) {
            customerRepository.findByEmail(identifier)
                    .ifPresent(customer ->
                            matches.add(createUserDetails(
                                    principalOf(customer.getPhone(), customer.getEmail()),
                                    customer.getPasswordHash(),
                                    customer.getStatus(),
                                    customer.isEmailVerified(),
                                    true,
                                    "CUSTOMER",
                                    hasShop(customer.getId())
                            ))
                    );
            artisanRepository.findByEmail(identifier)
                    .ifPresent(artisan ->
                            matches.add(createUserDetails(
                                    principalOf(artisan.getPhone(), artisan.getEmail()),
                                    artisan.getPasswordHash(),
                                    artisan.getStatus(),
                                    artisan.isEmailVerified(),
                                    artisan.getVerified() == VerificationStatus.APPROVED,
                                    "ARTISAN",
                                    hasArtisanShop(artisan.getId())
                            ))
                    );
            adminRepository.findByEmail(identifier)
                    .ifPresent(admin ->
                            matches.add(createUserDetails(
                                    principalOf(admin.getPhone(), admin.getEmail()),
                                    admin.getPasswordHash(),
                                    admin.getStatus(),
                                    admin.isEmailVerified(),
                                    true,
                                    "ADMIN",
                                    false
                            ))
                    );
        }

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
            boolean emailVerified,
            boolean adminApproved,
            String role,
            boolean seller) {

        String[] roles = seller ? new String[] {role, "SELLER"} : new String[] {role};
        return User.withUsername(phone)
                .password(passwordHash)
                .roles(roles)
                .disabled(status == UserStatus.INACTIVE || !emailVerified || !adminApproved)
                .accountLocked(
                        status == UserStatus.SUSPENDED
                        || status == UserStatus.BLOCKED
                )
                .build();
    }

    private boolean hasShop(UUID customerId) {
        return shopRepository.existsByOwnerCustomer_Id(customerId);
    }

    private boolean hasArtisanShop(UUID artisanId) {
        return shopRepository.existsByOwnerArtisan_Id(artisanId);
    }

    private String principalOf(String phone, String email) {
        return (phone != null && !phone.isBlank()) ? phone : email;
    }
}
