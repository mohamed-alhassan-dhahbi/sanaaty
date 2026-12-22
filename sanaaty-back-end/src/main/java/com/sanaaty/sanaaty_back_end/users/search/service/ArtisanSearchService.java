package com.sanaaty.sanaaty_back_end.users.search.service;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.geo.validation.GeoCoordinateValidator;
import com.sanaaty.sanaaty_back_end.geo.validation.GeoSearchCriteria;
import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.search.ArtisanSearchSpecification;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;

@Service
public class ArtisanSearchService {

    public static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_FILTER_LENGTH = 100;

    private final ArtisanRepository artisanRepository;

    public ArtisanSearchService(ArtisanRepository artisanRepository) {
        this.artisanRepository = artisanRepository;
    }

    @Transactional(readOnly = true)
    public ArtisanSearchPageResponse search(
            UUID tradeId,
            UUID specialtyId,
            String keyword,
            String city,
            int page,
            int size) {
        return search(tradeId, specialtyId, keyword, city, null, null, null, page, size);
    }

    @Transactional(readOnly = true)
    public ArtisanSearchPageResponse search(
            UUID tradeId,
            UUID specialtyId,
            String keyword,
            String city,
            Double latitude,
            Double longitude,
            Double radiusKm,
            int page,
            int size) {
        if (page < 0) {
            throw badRequest("Page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("Page size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }

        GeoSearchCriteria geoCriteria = GeoCoordinateValidator.validateSearch(latitude, longitude, radiusKm);
        String normalizedKeyword = normalizeFilter(keyword, "keyword");
        String normalizedCity = normalizeFilter(city, "city");
        PageRequest pageable = PageRequest.of(page, size);

        if (geoCriteria == null) {
            Page<ArtisanPublicResponse> results = artisanRepository.findAll(
                            ArtisanSearchSpecification.matching(
                                    tradeId, specialtyId, normalizedKeyword, normalizedCity),
                            pageable)
                    .map(ArtisanPublicResponse::from);
            return ArtisanSearchPageResponse.from(results);
        }

        Map<UUID, Double> distanceById = new LinkedHashMap<>();
        for (Object[] row : artisanRepository.findNearbyActiveIdsAndDistances(
                geoCriteria.latitude(),
                geoCriteria.longitude(),
                geoCriteria.radiusMeters())) {
            UUID artisanId = (UUID) row[0];
            Double distanceMeters = ((Number) row[1]).doubleValue();
            distanceById.put(artisanId, GeoCoordinateValidator.roundDistanceKm(distanceMeters));
        }
        if (distanceById.isEmpty()) {
            return ArtisanSearchPageResponse.from(Page.empty(pageable));
        }

        Specification<Artisan> baseSpec = ArtisanSearchSpecification.matching(
                tradeId, specialtyId, normalizedKeyword, normalizedCity);
        Specification<Artisan> withinIds = (root, query, cb) -> root.get("id").in(distanceById.keySet());
        List<Artisan> matching = artisanRepository.findAll(baseSpec.and(withinIds));

        List<ArtisanPublicResponse> sorted = matching.stream()
                .sorted(Comparator
                        .comparingDouble((Artisan artisan) -> distanceById.getOrDefault(artisan.getId(), Double.MAX_VALUE))
                        .thenComparing(Artisan::getId))
                .map(artisan -> ArtisanPublicResponse.from(artisan, distanceById.get(artisan.getId())))
                .toList();

        return ArtisanSearchPageResponse.from(paginate(sorted, pageable));
    }

    private Page<ArtisanPublicResponse> paginate(List<ArtisanPublicResponse> items, PageRequest pageable) {
        int start = (int) Math.min(pageable.getOffset(), items.size());
        int end = Math.min(start + pageable.getPageSize(), items.size());
        return new PageImpl<>(items.subList(start, end), pageable, items.size());
    }

    private String normalizeFilter(String value, String name) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim();
        if (normalized.length() > MAX_FILTER_LENGTH) {
            throw badRequest(name + " must not exceed " + MAX_FILTER_LENGTH + " characters.");
        }
        return normalized;
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
