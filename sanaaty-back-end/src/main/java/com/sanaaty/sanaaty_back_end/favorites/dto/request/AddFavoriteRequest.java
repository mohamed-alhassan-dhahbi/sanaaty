package com.sanaaty.sanaaty_back_end.favorites.dto.request;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.favorites.enums.FavoriteTargetType;

import jakarta.validation.constraints.NotNull;

public record AddFavoriteRequest(
        @NotNull FavoriteTargetType targetType,
        @NotNull UUID targetId) {
}
