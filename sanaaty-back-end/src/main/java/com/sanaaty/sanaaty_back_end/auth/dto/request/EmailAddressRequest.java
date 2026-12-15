package com.sanaaty.sanaaty_back_end.auth.dto.request;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EmailAddressRequest(
        @NotNull AccountType accountType,
        @NotBlank @Email @Size(max = 150) String email
) {}
