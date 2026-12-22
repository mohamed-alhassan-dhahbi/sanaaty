package com.sanaaty.sanaaty_back_end.favorites.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.favorites.dto.request.AddFavoriteRequest;
import com.sanaaty.sanaaty_back_end.favorites.dto.response.FavoriteResponse;
import com.sanaaty.sanaaty_back_end.favorites.service.FavoriteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public List<FavoriteResponse> getMyFavorites(Authentication authentication) {
        return favoriteService.getMyFavorites(authentication);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public FavoriteResponse add(
            Authentication authentication,
            @Valid @RequestBody AddFavoriteRequest request) {
        return favoriteService.add(authentication, request);
    }

    @DeleteMapping("/{favoriteId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<Void> remove(
            Authentication authentication,
            @PathVariable UUID favoriteId) {
        favoriteService.remove(authentication, favoriteId);
        return ResponseEntity.noContent().build();
    }
}
