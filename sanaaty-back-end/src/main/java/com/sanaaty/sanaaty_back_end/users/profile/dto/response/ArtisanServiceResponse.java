package com.sanaaty.sanaaty_back_end.users.profile.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOfferedService;

public record ArtisanServiceResponse(
        UUID id,
        String name,
        String description
) {

    public static ArtisanServiceResponse from(ArtisanOfferedService service) {
        return new ArtisanServiceResponse(service.getId(), service.getName(), service.getDescription());
    }
}
