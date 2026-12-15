package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

public record ArtisanPrivateResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        boolean emailVerified,
        String phone,
        UserStatus status,
        VerificationStatus verificationStatus,
        String description,
        Integer experience,
        Instant createdAt,
        Instant updatedAt,
        Instant lastLoginAt
) implements PrivateProfileResponse {

    public static ArtisanPrivateResponse from(Artisan artisan) {
        return new ArtisanPrivateResponse(
                artisan.getId(),
                artisan.getFirstName(),
                artisan.getLastName(),
                artisan.getEmail(),
                artisan.isEmailVerified(),
                artisan.getPhone(),
                artisan.getStatus(),
                artisan.getVerified(),
                artisan.getDescription(),
                artisan.getExperience(),
                artisan.getCreatedAt(),
                artisan.getUpdatedAt(),
                artisan.getLastLoginAt());
    }
}
