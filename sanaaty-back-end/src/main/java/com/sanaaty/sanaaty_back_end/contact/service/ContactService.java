package com.sanaaty.sanaaty_back_end.contact.service;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.contact.dto.response.ContactResponse;
import com.sanaaty.sanaaty_back_end.contact.enums.ContactTargetType;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class ContactService {

    private final ArtisanRepository artisanRepository;
    private final CustomerRepository customerRepository;
    private final ShopRepository shopRepository;
    private final ProductCatalogService productCatalogService;

    public ContactService(
            ArtisanRepository artisanRepository,
            CustomerRepository customerRepository,
            ShopRepository shopRepository,
            ProductCatalogService productCatalogService) {
        this.artisanRepository = artisanRepository;
        this.customerRepository = customerRepository;
        this.shopRepository = shopRepository;
        this.productCatalogService = productCatalogService;
    }

    @Transactional(readOnly = true)
    public ContactResponse getArtisanContact(Authentication authentication, UUID artisanId) {
        requireActiveCaller(authentication);
        Artisan artisan = artisanRepository.findById(artisanId)
                .filter(candidate -> candidate.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> notFound("Artisan profile not found."));
        return ContactResponse.from(ContactTargetType.ARTISAN, artisan.getId(), artisan.getPhone());
    }

    @Transactional(readOnly = true)
    public ContactResponse getShopContact(Authentication authentication, UUID shopId) {
        requireActiveCaller(authentication);
        Shop shop = shopRepository.findById(shopId)
                .filter(this::isShopPublic)
                .orElseThrow(() -> notFound("Shop profile not found."));
        return ContactResponse.from(ContactTargetType.SHOP, shop.getId(), shop.getPhone());
    }

    @Transactional(readOnly = true)
    public ContactResponse getProductContact(Authentication authentication, UUID productId) {
        requireActiveCaller(authentication);
        ProductDetailResponse product = productCatalogService.getProductDetails(productId);
        Shop shop = shopRepository.findById(product.seller().id())
                .filter(this::isShopPublic)
                .orElseThrow(() -> notFound("Product not found."));
        return ContactResponse.from(ContactTargetType.PRODUCT, productId, shop.getPhone());
    }

    private void requireActiveCaller(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        boolean artisanRole = hasAuthority(authentication, "ROLE_ARTISAN");
        boolean customerRole = hasAuthority(authentication, "ROLE_CUSTOMER");

        if (artisanRole) {
            Artisan caller = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (caller.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return;
        }
        if (customerRole) {
            Customer caller = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (caller.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return;
        }

        throw new AccessDeniedException("Only customers and artisans may view contact details.");
    }

    private boolean isShopPublic(Shop shop) {
        if (shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            return false;
        }
        Customer ownerCustomer = shop.getOwnerCustomer();
        if (ownerCustomer != null) {
            return ownerCustomer.getStatus() == UserStatus.ACTIVE;
        }
        Artisan ownerArtisan = shop.getOwnerArtisan();
        return ownerArtisan != null && ownerArtisan.getStatus() == UserStatus.ACTIVE;
    }

    private boolean hasAuthority(Authentication authentication, String authority) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority::equals);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
