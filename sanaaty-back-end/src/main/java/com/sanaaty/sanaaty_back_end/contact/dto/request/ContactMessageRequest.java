package com.sanaaty.sanaaty_back_end.contact.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactMessageRequest(
        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 120)
        String name,

        @NotBlank(message = "L'adresse e-mail est obligatoire.")
        @Email(message = "Adresse e-mail invalide.")
        @Size(max = 150)
        String email,

        @Size(max = 150)
        String subject,

        @NotBlank(message = "Le message est obligatoire.")
        @Size(max = 2000)
        String message
) {}
