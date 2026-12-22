package com.sanaaty.sanaaty_back_end.shops.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.shops.dto.request.ShopProfileRequest;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPrivateResponse;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@ExtendWith(MockitoExtension.class)
class ShopProfileServiceTest {

    @Mock
    private ShopRepository shopRepository;
    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private ArtisanRepository artisanRepository;
    @Mock
    private Authentication authentication;

    @Test
    void customerCanCreateShopProfile() {
        UUID customerId = UUID.randomUUID();
        Customer customer = new Customer();
        customer.setId(customerId);
        customer.setPhone("22111222");
        when(authentication.getName()).thenReturn("22111222");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> authorities("ROLE_CUSTOMER"));
        when(customerRepository.findByPhone("22111222")).thenReturn(Optional.of(customer));
        when(shopRepository.findByOwnerCustomer_Id(customerId)).thenReturn(Optional.empty());
        when(shopRepository.saveAndFlush(any(Shop.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ShopProfileService service = new ShopProfileService(
                shopRepository, customerRepository, artisanRepository);
        ShopPrivateResponse response = service.createOrUpdateMyShop(
                authentication,
                new ShopProfileRequest(
                        SellerType.BOUTIQUE,
                        " Boutique Sana ",
                        "Description",
                        "Rue privée",
                        "Tunis",
                        "+21622111222"));

        assertEquals("Boutique Sana", response.tradeName());
        assertEquals(customerId, response.ownerCustomerId());
        assertNull(response.ownerArtisanId());
        assertEquals(ShopVerificationStatus.PENDING, response.verificationStatus());
    }

    @Test
    void artisanCanCreateShopProfile() {
        UUID artisanId = UUID.randomUUID();
        Artisan artisan = new Artisan();
        artisan.setId(artisanId);
        artisan.setPhone("22333444");
        when(authentication.getName()).thenReturn("22333444");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> authorities("ROLE_ARTISAN"));
        when(artisanRepository.findByPhone("22333444")).thenReturn(Optional.of(artisan));
        when(shopRepository.findByOwnerArtisan_Id(artisanId)).thenReturn(Optional.empty());
        when(shopRepository.saveAndFlush(any(Shop.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ShopProfileService service = new ShopProfileService(
                shopRepository, customerRepository, artisanRepository);
        ShopPrivateResponse response = service.createOrUpdateMyShop(
                authentication,
                new ShopProfileRequest(
                        SellerType.ARTISAN,
                        "Atelier Amira",
                        null,
                        null,
                        "Sfax",
                        null));

        assertEquals(artisanId, response.ownerArtisanId());
        assertEquals(SellerType.ARTISAN, response.sellerType());
    }

    @Test
    void duplicateCustomerShopIsRejected() {
        UUID customerId = UUID.randomUUID();
        Customer customer = new Customer();
        customer.setId(customerId);
        customer.setPhone("22111222");
        Shop existing = new Shop();
        existing.setOwnerCustomer(customer);
        when(authentication.getName()).thenReturn("22111222");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> authorities("ROLE_CUSTOMER"));
        when(customerRepository.findByPhone("22111222")).thenReturn(Optional.of(customer));
        when(shopRepository.findByOwnerCustomer_Id(customerId)).thenReturn(Optional.of(existing));
        when(shopRepository.saveAndFlush(any(Shop.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ShopProfileService service = new ShopProfileService(
                shopRepository, customerRepository, artisanRepository);
        ShopPrivateResponse response = service.createOrUpdateMyShop(
                authentication,
                new ShopProfileRequest(SellerType.BOUTIQUE, "Boutique Mise a jour", null, null, null, null));

        assertEquals(existing, shopRepository.findByOwnerCustomer_Id(customerId).orElseThrow());
        assertEquals("Boutique Mise a jour", response.tradeName());
    }

    @Test
    void suspendedShopHasNoPublicProfile() {
        UUID shopId = UUID.randomUUID();
        Shop shop = new Shop();
        shop.setId(shopId);
        shop.setVerificationStatus(ShopVerificationStatus.SUSPENDED);
        when(shopRepository.findById(shopId)).thenReturn(Optional.of(shop));

        ShopProfileService service = new ShopProfileService(
                shopRepository, customerRepository, artisanRepository);

        assertThrows(ResponseStatusException.class, () -> service.getPublicProfile(shopId));
    }

    private Collection<? extends GrantedAuthority> authorities(String role) {
        return List.of(new SimpleGrantedAuthority(role));
    }
}
