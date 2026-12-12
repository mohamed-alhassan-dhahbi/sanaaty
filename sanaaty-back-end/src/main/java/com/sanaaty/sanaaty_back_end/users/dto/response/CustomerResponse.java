package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerResponse(
    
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
    Instant createdAt,
    Instant updatedAt,
    Instant lastLoginAt
) {}
