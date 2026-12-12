package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ArtisanResponse(
    
    @NotNull
    UUID id,

    @NotBlank
    @Size(min = 2, max = 50)
    String firstName,
    
    @NotBlank
    @Size(min = 2, max = 50)
    String lastName,
    
    @Email
    String email,
    
    @NotBlank
    @Pattern(regexp = "^\\+?[0-9]{8,15}$")
    String phone,
    
    @NotNull
    UserStatus status,
    
    @NotNull
    VerificationStatus verified,
    
    @Size(max = 1000)
    String description,
    
    @Min(0)
    @Max(70)
    Integer experience,
    
    @NotNull
    Instant createdAt,
    Instant updatedAt,
    Instant lastLoginAt
) {}
