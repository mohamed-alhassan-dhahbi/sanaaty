package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public record AdminPrivateResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        boolean emailVerified,
        String phone,
        UserStatus status,
        Instant createdAt,
        Instant updatedAt,
        Instant lastLoginAt) implements PrivateProfileResponse {

    public static AdminPrivateResponse from(Admin admin) {
        return new AdminPrivateResponse(
                admin.getId(),
                admin.getFirstName(),
                admin.getLastName(),
                admin.getEmail(),
                admin.isEmailVerified(),
                admin.getPhone(),
                admin.getStatus(),
                admin.getCreatedAt(),
                admin.getUpdatedAt(),
                admin.getLastLoginAt());
    }
}
