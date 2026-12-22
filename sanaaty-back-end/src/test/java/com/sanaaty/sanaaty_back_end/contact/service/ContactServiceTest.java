package com.sanaaty.sanaaty_back_end.contact.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.contact.dto.response.ContactResponse;
import com.sanaaty.sanaaty_back_end.contact.enums.ContactTargetType;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@ExtendWith(MockitoExtension.class)
class ContactServiceTest {

    @Mock
    private ArtisanRepository artisanRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private ShopRepository shopRepository;

    @Mock
    private ProductCatalogService productCatalogService;

    @InjectMocks
    private ContactService contactService;

    @Test
    void activeCustomerCanReadActiveArtisanContactAndWhatsappUrl() {
        Customer caller = activeCustomer("+21620111222");
        Artisan target = activeArtisan(UUID.randomUUID(), "+216 22-333-444");
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(artisanRepository.findById(target.getId())).thenReturn(Optional.of(target));

        ContactResponse response = contactService.getArtisanContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), target.getId());

        assertEquals(ContactTargetType.ARTISAN, response.targetType());
        assertEquals(target.getId(), response.targetId());
        assertEquals("+216 22-333-444", response.phone());
        assertEquals("https://wa.me/21622333444", response.whatsappUrl());
    }

    @Test
    void activeArtisanCanReadPublicShopContact() {
        Artisan caller = activeArtisan(UUID.randomUUID(), "+21620000111");
        Customer shopOwner = activeCustomer("+21620999888");
        Shop shop = publicShop(UUID.randomUUID(), shopOwner, "0021655666777");
        when(artisanRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(shopRepository.findById(shop.getId())).thenReturn(Optional.of(shop));

        ContactResponse response = contactService.getShopContact(auth(caller.getPhone(), "ROLE_ARTISAN"), shop.getId());

        assertEquals(ContactTargetType.SHOP, response.targetType());
        assertEquals(shop.getId(), response.targetId());
        assertEquals("0021655666777", response.phone());
        assertEquals("https://wa.me/21655666777", response.whatsappUrl());
    }

    @Test
    void shopWithoutPhoneDoesNotLeakOwnerPhone() {
        Customer caller = activeCustomer("+21620111222");
        Customer shopOwner = activeCustomer("+21620999888");
        Shop shop = publicShop(UUID.randomUUID(), shopOwner, "   ");
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(shopRepository.findById(shop.getId())).thenReturn(Optional.of(shop));

        ContactResponse response = contactService.getShopContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), shop.getId());

        assertNull(response.phone());
        assertNull(response.whatsappUrl());
    }

    @Test
    void localEightDigitPhoneDoesNotInventCountryCodeForWhatsapp() {
        ContactResponse response = ContactResponse.from(ContactTargetType.ARTISAN, UUID.randomUUID(), "22333444");

        assertEquals("22333444", response.phone());
        assertNull(response.whatsappUrl());
    }

    @Test
    void bareInternationalDigitsBuildWhatsappUrl() {
        ContactResponse response = ContactResponse.from(ContactTargetType.SHOP, UUID.randomUUID(), "21622333444");

        assertEquals("https://wa.me/21622333444", response.whatsappUrl());
    }

    @Test
    void activeCustomerCanReadPublicProductContact() {
        Customer caller = activeCustomer("+21620111222");
        Customer shopOwner = activeCustomer("+21620999888");
        UUID shopId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        Shop shop = publicShop(shopId, shopOwner, "+21650111222");
        ProductDetailResponse detail = new ProductDetailResponse(
                productId,
                UUID.randomUUID(),
                "Tools",
                "Drill",
                "Bosch",
                "Cordless drill",
                new BigDecimal("250.00"),
                ProductCondition.NEUF,
                ProductPublicationStatus.ACTIVE,
                ProductAvailabilityStatus.IN_STOCK,
                true,
                false,
                List.of(),
                new ShopPublicResponse(
                        shopId, SellerType.BOUTIQUE, "Brico", null, "Tunis", false,
                        ShopVerificationStatus.VERIFIED, Instant.now()),
                Instant.now());

        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(productCatalogService.getProductDetails(productId)).thenReturn(detail);
        when(shopRepository.findById(shopId)).thenReturn(Optional.of(shop));

        ContactResponse response = contactService.getProductContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), productId);

        assertEquals(ContactTargetType.PRODUCT, response.targetType());
        assertEquals(productId, response.targetId());
        assertEquals("+21650111222", response.phone());
        assertEquals("https://wa.me/21650111222", response.whatsappUrl());
    }

    @Test
    void inactiveArtisanTargetReturnsNotFound() {
        Customer caller = activeCustomer("+21620111222");
        Artisan target = activeArtisan(UUID.randomUUID(), "+21622333444");
        target.setStatus(UserStatus.SUSPENDED);
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(artisanRepository.findById(target.getId())).thenReturn(Optional.of(target));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> contactService.getArtisanContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), target.getId()));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void suspendedShopOrInactiveOwnerReturnsNotFound() {
        Customer caller = activeCustomer("+21620111222");
        Customer activeOwner = activeCustomer("+21620999888");
        Shop suspendedShop = publicShop(UUID.randomUUID(), activeOwner, "+21650111222");
        suspendedShop.setVerificationStatus(ShopVerificationStatus.SUSPENDED);

        Customer inactiveOwner = activeCustomer("+21620888777");
        inactiveOwner.setStatus(UserStatus.INACTIVE);
        Shop shopWithInactiveOwner = publicShop(UUID.randomUUID(), inactiveOwner, "+21650111223");

        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(shopRepository.findById(suspendedShop.getId())).thenReturn(Optional.of(suspendedShop));
        when(shopRepository.findById(shopWithInactiveOwner.getId())).thenReturn(Optional.of(shopWithInactiveOwner));

        ResponseStatusException first = assertThrows(
                ResponseStatusException.class,
                () -> contactService.getShopContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), suspendedShop.getId()));
        ResponseStatusException second = assertThrows(
                ResponseStatusException.class,
                () -> contactService.getShopContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), shopWithInactiveOwner.getId()));

        assertEquals(HttpStatus.NOT_FOUND, first.getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, second.getStatusCode());
    }

    @Test
    void nonPublicProductReturnsNotFound() {
        Customer caller = activeCustomer("+21620111222");
        UUID productId = UUID.randomUUID();
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));
        when(productCatalogService.getProductDetails(productId))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> contactService.getProductContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), productId));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void suspendedCallerReturnsUnauthorized() {
        Customer caller = activeCustomer("+21620111222");
        caller.setStatus(UserStatus.SUSPENDED);
        when(customerRepository.findByPhone(caller.getPhone())).thenReturn(Optional.of(caller));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> contactService.getArtisanContact(auth(caller.getPhone(), "ROLE_CUSTOMER"), UUID.randomUUID()));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void adminRoleOnlyIsDenied() {
        assertThrows(
                AccessDeniedException.class,
                () -> contactService.getArtisanContact(auth("+21699000111", "ROLE_ADMIN"), UUID.randomUUID()));
    }

    private Authentication auth(String phone, String role) {
        return new UsernamePasswordAuthenticationToken(
                phone, "n/a", List.of(new SimpleGrantedAuthority(role)));
    }

    private Customer activeCustomer(String phone) {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone(phone);
        customer.setStatus(UserStatus.ACTIVE);
        return customer;
    }

    private Artisan activeArtisan(UUID id, String phone) {
        Artisan artisan = new Artisan();
        artisan.setId(id);
        artisan.setPhone(phone);
        artisan.setStatus(UserStatus.ACTIVE);
        return artisan;
    }

    private Shop publicShop(UUID id, Customer owner, String phone) {
        Shop shop = new Shop();
        shop.setId(id);
        shop.setOwnerCustomer(owner);
        shop.setPhone(phone);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        return shop;
    }
}
