package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public interface PrivateProfileResponse {

    UUID id();

    String firstName();

    String lastName();

    String email();

    boolean emailVerified();

    String phone();

    UserStatus status();

    Instant createdAt();

    Instant updatedAt();

    Instant lastLoginAt();
}
