package com.sanaaty.sanaaty_back_end.users.profile.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

public record ArtisanVerificationStatusResponse(
        UUID artisanId,
        VerificationStatus verificationStatus
) {

    public static ArtisanVerificationStatusResponse from(Artisan artisan) {
        return new ArtisanVerificationStatusResponse(artisan.getId(), artisan.getVerified());
    }
}
