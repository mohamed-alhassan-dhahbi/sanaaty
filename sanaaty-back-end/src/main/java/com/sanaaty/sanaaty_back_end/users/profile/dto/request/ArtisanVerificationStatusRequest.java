package com.sanaaty.sanaaty_back_end.users.profile.dto.request;

import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

import jakarta.validation.constraints.NotNull;

public record ArtisanVerificationStatusRequest(
        @NotNull VerificationStatus verificationStatus
) {
}
