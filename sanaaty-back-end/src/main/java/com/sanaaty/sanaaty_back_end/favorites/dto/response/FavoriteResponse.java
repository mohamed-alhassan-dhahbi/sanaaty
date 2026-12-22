package com.sanaaty.sanaaty_back_end.favorites.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.favorites.entity.Favorite;
import com.sanaaty.sanaaty_back_end.favorites.enums.FavoriteTargetType;

public record FavoriteResponse(
        UUID id,
        FavoriteTargetType targetType,
        UUID targetId,
        Instant createdAt) {

    public static FavoriteResponse from(Favorite favorite) {
        if (favorite.getProduct() != null) {
            return new FavoriteResponse(
                    favorite.getId(),
                    FavoriteTargetType.PRODUCT,
                    favorite.getProduct().getId(),
                    favorite.getCreatedAt());
        }
        if (favorite.getShop() != null) {
            return new FavoriteResponse(
                    favorite.getId(),
                    FavoriteTargetType.SHOP,
                    favorite.getShop().getId(),
                    favorite.getCreatedAt());
        }
        if (favorite.getArtisanTarget() != null) {
            return new FavoriteResponse(
                    favorite.getId(),
                    FavoriteTargetType.ARTISAN,
                    favorite.getArtisanTarget().getId(),
                    favorite.getCreatedAt());
        }
        throw new IllegalStateException("A favorite must reference one target.");
    }
}
