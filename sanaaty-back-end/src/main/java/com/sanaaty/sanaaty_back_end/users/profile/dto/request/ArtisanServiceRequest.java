package com.sanaaty.sanaaty_back_end.users.profile.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ArtisanServiceRequest(
        @NotBlank @Size(max = 150) String name,
        @Size(max = 2000) String description
) {
}
