package com.sanaaty.sanaaty_back_end.users.profile.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;

public record ArtisanServiceAreaResponse(
        UUID id,
        String city,
        String area
) {

    public static ArtisanServiceAreaResponse from(ArtisanServiceArea serviceArea) {
        return new ArtisanServiceAreaResponse(
                serviceArea.getId(), serviceArea.getCity(), serviceArea.getArea());
    }
}
