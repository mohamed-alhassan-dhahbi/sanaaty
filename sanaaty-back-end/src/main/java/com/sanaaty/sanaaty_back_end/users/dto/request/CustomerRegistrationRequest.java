package com.sanaaty.sanaaty_back_end.users.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerRegistrationRequest(
    
    @Size(min = 2, max = 50)
    String firstName,

    @Size(min = 2, max = 50)
    String lastName,

    @Email
    String email,

    @Size(min = 8, max = 100)
    String password,
    
    @Pattern(regexp = "^\\+?[0-9]{8,15}$")
    String phone

) {}