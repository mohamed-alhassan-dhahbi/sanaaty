package com.sanaaty.sanaaty_back_end.users.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCustomerRequest(

    @Size(min = 2, max = 50)
    String firstName,
    
    @Size(min = 2, max = 50)
    String lastName,
    
    @Email
    String email,
    
    @Pattern(regexp = "^\\+?[0-9]{8,15}$")
    String phone

) {}
