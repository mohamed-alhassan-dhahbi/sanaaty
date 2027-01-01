package com.sanaaty.sanaaty_back_end.shops.service;

import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.geo.validation.GeoCoordinateValidator;
import com.sanaaty.sanaaty_back_end.geo.validation.GeoSearchCriteria;
import com.sanaaty.sanaaty_back_end.shops.dto.request.ShopProfileRequest;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPrivateResponse;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopSearchPageResponse;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class ShopProfileService {

    public static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_FILTER_LENGTH = 100;

    private final ShopRepository shopRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;

    public ShopProfileService(
            ShopRepository shopRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository) {
        this.shopRepository = shopRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
    }

    @Transactional
    public ShopPrivateResponse createOrUpdateMyShop(
            Authentication authentication,
            ShopProfileRequest request) {
        CurrentOwner owner = findCurrentOwner(authentication);
        Shop shop = owner.shop();

        if (shop == null) {
            if (owner.customer() != null
                    && shopRepository.existsByOwnerCustomer_Id(owner.customer().getId())) {
                throw conflict();
            }
            if (owner.artisan() != null
                    && shopRepository.existsByOwnerArtisan_Id(owner.artisan().getId())) {
                throw conflict();
            }
            shop = new Shop();
            shop.setOwnerCustomer(owner.customer());
            shop.setOwnerArtisan(owner.artisan());
            shop.setVerified(false);
            shop.setVerificationStatus(ShopVerificationStatus.PENDING);
        }

        applyRequest(shop, request);
        return ShopPrivateResponse.from(shopRepository.saveAndFlush(shop));
    }

    @Transactional(readOnly = true)
    public ShopPrivateResponse getMyShop(Authentication authentication) {
        return ShopPrivateResponse.from(findCurrentOwner(authentication).shopOrThrow());
    }

    @Transactional(readOnly = true)
    public ShopPublicResponse getPublicProfile(UUID shopId) {
        return getPublicProfile(shopId, null, null);
    }

    @Transactional(readOnly = true)
    public ShopPublicResponse getPublicProfile(UUID shopId, Double latitude, Double longitude) {
        GeoCoordinateValidator.validate(latitude, longitude);
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> notFound("Shop profile not found."));
        if (shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            throw notFound("Shop profile not found.");
        }
        Double distanceKm = null;
        if (latitude != null && longitude != null) {
            distanceKm = GeoCoordinateValidator.roundDistanceKm(
                    shopRepository.computeDistanceMeters(shopId, latitude, longitude));
        }
        return ShopPublicResponse.from(shop, distanceKm);
    }

    @Transactional(readOnly = true)
    public ShopSearchPageResponse searchPublicShops(
            String keyword,
            String city,
            Double latitude,
            Double longitude,
            Double radiusKm,
            int page,
            int size) {
        if (page < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Page size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }

        GeoSearchCriteria geoCriteria = GeoCoordinateValidator.validateSearch(latitude, longitude, radiusKm);
        String normalizedKeyword = normalizeFilter(keyword, "keyword");
        String normalizedCity = normalizeFilter(city, "city");
        PageRequest pageable = PageRequest.of(page, size);

        Map<UUID, Double> distanceById = null;
        if (geoCriteria != null) {
            distanceById = new LinkedHashMap<>();
            for (Object[] row : shopRepository.findNearbyPublicIdsAndDistances(
                    geoCriteria.latitude(),
                    geoCriteria.longitude(),
                    geoCriteria.radiusMeters())) {
                distanceById.put(
                        (UUID) row[0],
                        GeoCoordinateValidator.roundDistanceKm(((Number) row[1]).doubleValue()));
            }
            if (distanceById.isEmpty()) {
                return ShopSearchPageResponse.from(Page.empty(pageable));
            }
        }

        final Map<UUID, Double> distances = distanceById;
        List<Shop> shops = (distances == null
                ? shopRepository.findAll()
                : shopRepository.findAllById(distances.keySet()))
                .stream()
                .filter(this::isPubliclyVisible)
                .filter(shop -> matchesKeyword(shop, normalizedKeyword))
                .filter(shop -> matchesCity(shop, normalizedCity))
                .toList();

        List<ShopPublicResponse> mapped;
        if (distances != null) {
            mapped = shops.stream()
                    .sorted(Comparator
                            .comparingDouble((Shop s) -> distances.getOrDefault(s.getId(), Double.MAX_VALUE))
                            .thenComparing(Shop::getId))
                    .map(s -> ShopPublicResponse.from(s, distances.get(s.getId())))
                    .toList();
        } else {
            mapped = shops.stream()
                    .sorted(Comparator
                            .comparing((Shop s) -> s.getTradeName().toLowerCase(Locale.ROOT))
                            .thenComparing(Shop::getId))
                    .map(ShopPublicResponse::from)
                    .toList();
        }

        int start = (int) Math.min(pageable.getOffset(), mapped.size());
        int end = Math.min(start + pageable.getPageSize(), mapped.size());
        return ShopSearchPageResponse.from(new PageImpl<>(mapped.subList(start, end), pageable, mapped.size()));
    }

    private boolean isPubliclyVisible(Shop shop) {
        if (shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            return false;
        }
        if (shop.getOwnerCustomer() != null) {
            return shop.getOwnerCustomer().getStatus() == UserStatus.ACTIVE;
        }
        return shop.getOwnerArtisan() != null && shop.getOwnerArtisan().getStatus() == UserStatus.ACTIVE;
    }

    private boolean matchesKeyword(Shop shop, String keyword) {
        if (keyword == null) {
            return true;
        }
        String lower = keyword.toLowerCase(Locale.ROOT);
        return (shop.getTradeName() != null && shop.getTradeName().toLowerCase(Locale.ROOT).contains(lower))
                || (shop.getDescription() != null && shop.getDescription().toLowerCase(Locale.ROOT).contains(lower));
    }

    private boolean matchesCity(Shop shop, String city) {
        if (city == null) {
            return true;
        }
        String lower = city.toLowerCase(Locale.ROOT);
        return (shop.getCity() != null && shop.getCity().toLowerCase(Locale.ROOT).contains(lower))
                || (shop.getPublicAddress() != null && shop.getPublicAddress().toLowerCase(Locale.ROOT).contains(lower));
    }

    private String normalizeFilter(String value, String name) {
        String normalized = normalizeOptional(value);
        if (normalized != null && normalized.length() > MAX_FILTER_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, name + " must not exceed " + MAX_FILTER_LENGTH + " characters.");
        }
        return normalized;
    }

    private void applyRequest(Shop shop, ShopProfileRequest request) {
        GeoCoordinateValidator.validate(request.latitude(), request.longitude());
        shop.setSellerType(request.sellerType());
        shop.setTradeName(normalizeRequired(request.tradeName()));
        shop.setDescription(normalizeOptional(request.description()));
        shop.setAddress(normalizeOptional(request.address()));
        shop.setPublicAddress(normalizeOptional(request.publicAddress()));
        shop.setCity(normalizeOptional(request.city()));
        shop.setLatitude(request.latitude());
        shop.setLongitude(request.longitude());
        shop.setPhone(normalizeOptional(request.phone()));
    }

    private CurrentOwner findCurrentOwner(Authentication authentication) {
        Collection<? extends GrantedAuthority> authorities = authentication.getAuthorities();
        boolean artisan = authorities.stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ARTISAN"));
        boolean customer = authorities.stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_CUSTOMER"));

        if (artisan) {
            Artisan account = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            Shop shop = shopRepository.findByOwnerArtisan_Id(account.getId()).orElse(null);
            return new CurrentOwner(null, account, shop);
        }
        if (customer) {
            Customer account = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            Shop shop = shopRepository.findByOwnerCustomer_Id(account.getId()).orElse(null);
            return new CurrentOwner(account, null, shop);
        }
        throw new AccessDeniedException("Only customers and artisans may create shop profiles.");
    }

    private String normalizeRequired(String value) {
        return value.trim();
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ResponseStatusException conflict() {
        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This account already has a shop profile.");
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private record CurrentOwner(Customer customer, Artisan artisan, Shop shop) {
        private Shop shopOrThrow() {
            if (shop == null) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Shop profile not found.");
            }
            return shop;
        }
    }
}
