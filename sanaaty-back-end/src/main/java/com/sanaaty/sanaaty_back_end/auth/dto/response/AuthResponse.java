package com.sanaaty.sanaaty_back_end.auth.dto.response;

import java.util.UUID;

public record AuthResponse(

    UUID id,
    String firstName,
    String lastName,
    String phone,
    String role,
    String accessToken,
    String refreshToken,
    String tokenType

) {}