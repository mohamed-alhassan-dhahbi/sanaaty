package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

public record AdminArtisanResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        String phone,
        boolean emailVerified,
        UserStatus status,
        VerificationStatus verificationStatus,
        UUID tradeId,
        String tradeName,
        Instant createdAt,
        Instant lastLoginAt) {

    public static AdminArtisanResponse from(Artisan artisan) {
        return new AdminArtisanResponse(
                artisan.getId(),
                artisan.getFirstName(),
                artisan.getLastName(),
                artisan.getEmail(),
                artisan.getPhone(),
                artisan.isEmailVerified(),
                artisan.getStatus(),
                artisan.getVerified(),
                artisan.getTrade() == null ? null : artisan.getTrade().getId(),
                artisan.getTrade() == null ? null : artisan.getTrade().getName(),
                artisan.getCreatedAt(),
                artisan.getLastLoginAt());
    }
}
