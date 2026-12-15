package com.sanaaty.sanaaty_back_end.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerRegistrationRequest(

    @NotBlank(message = "First name is required")
    @Size(max = 100)
    String firstName,

    @NotBlank(message = "Last name is required")
    @Size(max = 100)
    String lastName,

    @NotBlank(message = "Email is required")
    @Email
    String email,

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^(\\+216)?[0-9]{8}$")
    String phone,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100)
    String password

) {}
