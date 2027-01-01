package com.sanaaty.sanaaty_back_end.favorites.service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.favorites.dto.request.AddFavoriteRequest;
import com.sanaaty.sanaaty_back_end.favorites.dto.response.FavoriteResponse;
import com.sanaaty.sanaaty_back_end.favorites.entity.Favorite;
import com.sanaaty.sanaaty_back_end.favorites.enums.FavoriteTargetType;
import com.sanaaty.sanaaty_back_end.favorites.repository.FavoriteRepository;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final ProductCatalogService productCatalogService;
    private final ShopProfileService shopProfileService;
    private final ArtisanProfileService artisanProfileService;

    public FavoriteService(
            FavoriteRepository favoriteRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            ProductCatalogService productCatalogService,
            ShopProfileService shopProfileService,
            ArtisanProfileService artisanProfileService) {
        this.favoriteRepository = favoriteRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.productCatalogService = productCatalogService;
        this.shopProfileService = shopProfileService;
        this.artisanProfileService = artisanProfileService;
    }

    @Transactional
    public FavoriteResponse add(Authentication authentication, AddFavoriteRequest request) {
        FavoriteOwner owner = findOwner(authentication);
        Optional<Favorite> existing = findByOwnerAndTarget(owner, request.targetType(), request.targetId());
        if (existing.isPresent()) {
            return FavoriteResponse.from(existing.get());
        }

        validatePublicTarget(request.targetType(), request.targetId());
        favoriteRepository.insertIfAbsent(
                owner.customer() == null ? null : owner.customer().getId(),
                owner.artisan() == null ? null : owner.artisan().getId(),
                request.targetType() == FavoriteTargetType.PRODUCT ? request.targetId() : null,
                request.targetType() == FavoriteTargetType.SHOP ? request.targetId() : null,
                request.targetType() == FavoriteTargetType.ARTISAN ? request.targetId() : null);

        Favorite favorite = findByOwnerAndTarget(owner, request.targetType(), request.targetId())
                .orElseThrow(() -> new IllegalStateException("The favorite could not be persisted."));
        return FavoriteResponse.from(favorite);
    }

    @Transactional(readOnly = true)
    public List<FavoriteResponse> getMyFavorites(Authentication authentication) {
        FavoriteOwner owner = findOwner(authentication);
        List<Favorite> favorites = owner.customer() != null
                ? favoriteRepository.findAllByCustomer_IdOrderByCreatedAtDesc(owner.customer().getId())
                : favoriteRepository.findAllByArtisanOwner_IdOrderByCreatedAtDesc(owner.artisan().getId());
        return favorites.stream().map(FavoriteResponse::from).toList();
    }

    @Transactional
    public void remove(Authentication authentication, UUID favoriteId) {
        FavoriteOwner owner = findOwner(authentication);
        long deleted = owner.customer() != null
                ? favoriteRepository.deleteByIdAndCustomer_Id(favoriteId, owner.customer().getId())
                : favoriteRepository.deleteByIdAndArtisanOwner_Id(favoriteId, owner.artisan().getId());
        if (deleted == 0) {
            throw notFound();
        }
    }

    private Optional<Favorite> findByOwnerAndTarget(
            FavoriteOwner owner,
            FavoriteTargetType targetType,
            UUID targetId) {
        UUID customerId = owner.customer() == null ? null : owner.customer().getId();
        UUID artisanOwnerId = owner.artisan() == null ? null : owner.artisan().getId();
        return switch (targetType) {
            case PRODUCT -> customerId != null
                    ? favoriteRepository.findByCustomer_IdAndProduct_Id(customerId, targetId)
                    : favoriteRepository.findByArtisanOwner_IdAndProduct_Id(artisanOwnerId, targetId);
            case SHOP -> customerId != null
                    ? favoriteRepository.findByCustomer_IdAndShop_Id(customerId, targetId)
                    : favoriteRepository.findByArtisanOwner_IdAndShop_Id(artisanOwnerId, targetId);
            case ARTISAN -> customerId != null
                    ? favoriteRepository.findByCustomer_IdAndArtisanTarget_Id(customerId, targetId)
                    : favoriteRepository.findByArtisanOwner_IdAndArtisanTarget_Id(artisanOwnerId, targetId);
        };
    }

    private void validatePublicTarget(FavoriteTargetType targetType, UUID targetId) {
        switch (targetType) {
            case PRODUCT -> productCatalogService.getProductDetails(targetId);
            case SHOP -> shopProfileService.getPublicProfile(targetId);
            case ARTISAN -> artisanProfileService.getPublicProfile(targetId);
        }
    }

    private FavoriteOwner findOwner(Authentication authentication) {
        boolean artisanRole = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ARTISAN"::equals);
        boolean customerRole = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_CUSTOMER"::equals);

        if (artisanRole) {
            Artisan artisan = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> unauthorized());
            if (artisan.getStatus() != UserStatus.ACTIVE) {
                throw unauthorized();
            }
            return new FavoriteOwner(null, artisan);
        }
        if (customerRole) {
            Customer customer = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> unauthorized());
            if (customer.getStatus() != UserStatus.ACTIVE) {
                throw unauthorized();
            }
            return new FavoriteOwner(customer, null);
        }
        throw new AccessDeniedException("Only customers and artisans may manage favorites.");
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Favorite not found.");
    }

    private record FavoriteOwner(Customer customer, Artisan artisan) {
    }
}
