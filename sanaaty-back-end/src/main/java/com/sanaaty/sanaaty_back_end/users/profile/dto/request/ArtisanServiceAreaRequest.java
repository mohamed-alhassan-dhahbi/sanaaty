package com.sanaaty.sanaaty_back_end.users.profile.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ArtisanServiceAreaRequest(
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Size(max = 150) String area
) {
}
