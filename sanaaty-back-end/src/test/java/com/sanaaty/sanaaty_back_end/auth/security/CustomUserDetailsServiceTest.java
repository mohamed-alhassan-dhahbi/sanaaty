package com.sanaaty.sanaaty_back_end.auth.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;

class CustomUserDetailsServiceTest {

    @Test
    void accountCannotAuthenticateUntilItsEmailIsVerified() {
        Customer customer = new Customer();
        customer.setPhone("+21612345678");
        customer.setPasswordHash("encoded-password");
        customer.setStatus(UserStatus.ACTIVE);
        customer.setEmailVerified(false);
        customer.setId(java.util.UUID.randomUUID());

        CustomerRepository customers = mock(CustomerRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
        CustomUserDetailsService service = new CustomUserDetailsService(
                customers, mock(ArtisanRepository.class), mock(AdminRepository.class), mock(ShopRepository.class));

        UserDetails user = service.loadUserByUsername(customer.getPhone());

        assertFalse(user.isEnabled());
    }

    @Test
    void accountCanAuthenticateAfterItsEmailIsVerified() {
        Customer customer = new Customer();
        customer.setPhone("+21612345678");
        customer.setPasswordHash("encoded-password");
        customer.setStatus(UserStatus.ACTIVE);
        customer.setEmailVerified(true);
        customer.setId(java.util.UUID.randomUUID());

        CustomerRepository customers = mock(CustomerRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
        CustomUserDetailsService service = new CustomUserDetailsService(
                customers, mock(ArtisanRepository.class), mock(AdminRepository.class), mock(ShopRepository.class));

        UserDetails user = service.loadUserByUsername(customer.getPhone());

        assertTrue(user.isEnabled());
    }

    @Test
    void inactiveAccountCannotAuthenticate() {
        Customer customer = customer();
        customer.setStatus(UserStatus.INACTIVE);
        CustomerRepository customers = mock(CustomerRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));

        UserDetails user = service(customers, mock(ShopRepository.class))
                .loadUserByUsername(customer.getPhone());

        assertFalse(user.isEnabled());
    }

    @Test
    void suspendedAccountIsEnabledButLocked() {
        Customer customer = customer();
        customer.setStatus(UserStatus.SUSPENDED);
        CustomerRepository customers = mock(CustomerRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));

        UserDetails user = service(customers, mock(ShopRepository.class))
                .loadUserByUsername(customer.getPhone());

        assertTrue(user.isEnabled());
        assertFalse(user.isAccountNonLocked());
    }

    @Test
    void simpleCustomerHasNoSellerAuthority() {
        Customer customer = customer();
        CustomerRepository customers = mock(CustomerRepository.class);
        ShopRepository shops = mock(ShopRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
        when(shops.existsByOwnerCustomer_Id(customer.getId())).thenReturn(false);

        UserDetails user = service(customers, shops).loadUserByUsername(customer.getPhone());

        assertTrue(user.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_CUSTOMER")));
        assertFalse(user.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_SELLER")));
    }

    @Test
    void shopOwnerReceivesSellerAuthorityAlongsideCustomerAuthority() {
        Customer customer = customer();
        CustomerRepository customers = mock(CustomerRepository.class);
        ShopRepository shops = mock(ShopRepository.class);
        when(customers.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
        when(shops.existsByOwnerCustomer_Id(customer.getId())).thenReturn(true);

        UserDetails user = service(customers, shops).loadUserByUsername(customer.getPhone());

        assertTrue(user.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_CUSTOMER")));
        assertTrue(user.getAuthorities().stream().anyMatch(authority ->
                authority.getAuthority().equals("ROLE_SELLER")));
    }

    @Test
    void artisanCannotAuthenticateUntilAdminApprovesAccount() {
        Artisan artisan = new Artisan();
        artisan.setId(java.util.UUID.randomUUID());
        artisan.setPhone("+21622334455");
        artisan.setPasswordHash("encoded-password");
        artisan.setStatus(UserStatus.ACTIVE);
        artisan.setEmailVerified(true);
        artisan.setVerified(VerificationStatus.PENDING);

        ArtisanRepository artisans = mock(ArtisanRepository.class);
        when(artisans.findByPhone(artisan.getPhone())).thenReturn(Optional.of(artisan));
        CustomUserDetailsService service = new CustomUserDetailsService(
                mock(CustomerRepository.class), artisans, mock(AdminRepository.class), mock(ShopRepository.class));

        UserDetails pendingUser = service.loadUserByUsername(artisan.getPhone());
        assertFalse(pendingUser.isEnabled());

        artisan.setVerified(VerificationStatus.APPROVED);
        UserDetails approvedUser = service.loadUserByUsername(artisan.getPhone());
        assertTrue(approvedUser.isEnabled());
    }

    private Customer customer() {
        Customer customer = new Customer();
        customer.setId(java.util.UUID.randomUUID());
        customer.setPhone("+21612345678");
        customer.setPasswordHash("encoded-password");
        customer.setStatus(UserStatus.ACTIVE);
        customer.setEmailVerified(true);
        return customer;
    }

    private CustomUserDetailsService service(CustomerRepository customers, ShopRepository shops) {
        return new CustomUserDetailsService(
                customers, mock(ArtisanRepository.class), mock(AdminRepository.class), shops);
    }
}
