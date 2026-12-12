package com.sanaaty.sanaaty_back_end.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LoginRequest(

    @NotBlank(message = "Phone number or email is required")
    @Size(max = 150)
    String identifier,

    @NotBlank(message = "Password is required")
    String password

) {}
