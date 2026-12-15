package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

public record ArtisanPublicResponse(
        UUID id,
        String firstName,
        String lastName,
        VerificationStatus verificationStatus,
        String description,
        Integer experience,
        Instant createdAt
) {

    public static ArtisanPublicResponse from(Artisan artisan) {
        return new ArtisanPublicResponse(
                artisan.getId(),
                artisan.getFirstName(),
                artisan.getLastName(),
                artisan.getVerified(),
                artisan.getDescription(),
                artisan.getExperience(),
                artisan.getCreatedAt());
    }
}
