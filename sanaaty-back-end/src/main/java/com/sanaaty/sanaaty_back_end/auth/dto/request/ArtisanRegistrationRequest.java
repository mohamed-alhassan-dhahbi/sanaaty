package com.sanaaty.sanaaty_back_end.auth.dto.request;

import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanOpeningHourRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceAreaRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ArtisanRegistrationRequest(

    @NotBlank(message = "First name is required")
    @Size(max = 100)
    String firstName,

    @NotBlank(message = "Last name is required")
    @Size(max = 100)
    String lastName,

    @Email
    @Size(max = 150)
    String email,

    @Pattern(regexp = "^$|^(\\+216)?[0-9]{8}$")
    String phone,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100)
    String password,

    @Size(max = 150)
    String description,

    @PositiveOrZero(message = "Experience cannot be negative")
    Integer experience,

    UUID tradeId,

    List<@NotNull UUID> specialtyIds,

    List<@NotNull @Valid ArtisanServiceRequest> services,

    List<@NotNull @Valid ArtisanServiceAreaRequest> serviceAreas,

    List<@NotNull @Valid ArtisanOpeningHourRequest> openingHours,

    Double latitude,

    Double longitude

) {

    public ArtisanRegistrationRequest(
            String firstName,
            String lastName,
            String email,
            String phone,
            String password,
            String description,
            Integer experience) {
        this(firstName, lastName, email, phone, password, description, experience,
                null, null, null, null, null, null, null);
    }

    @AssertTrue(message = "L'adresse e-mail ou le numéro de téléphone est obligatoire.")
    public boolean isContactProvided() {
        boolean hasEmail = email != null && !email.isBlank();
        boolean hasPhone = phone != null && !phone.isBlank();
        return hasEmail || hasPhone;
    }
}
