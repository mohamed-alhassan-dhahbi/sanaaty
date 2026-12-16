package com.sanaaty.sanaaty_back_end.users.search.service;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;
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
        if (page < 0) {
            throw badRequest("Page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("Page size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }

        String normalizedKeyword = normalizeFilter(keyword, "keyword");
        String normalizedCity = normalizeFilter(city, "city");
        Page<ArtisanPublicResponse> results = artisanRepository.findAll(
                        ArtisanSearchSpecification.matching(
                                tradeId, specialtyId, normalizedKeyword, normalizedCity),
                        PageRequest.of(page, size))
                .map(ArtisanPublicResponse::from);
        return ArtisanSearchPageResponse.from(results);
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
