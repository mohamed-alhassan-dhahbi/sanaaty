package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public record CustomerPrivateResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        boolean emailVerified,
        String phone,
        UserStatus status,
        Instant createdAt,
        Instant updatedAt,
        Instant lastLoginAt
) implements PrivateProfileResponse {

    public static CustomerPrivateResponse from(Customer customer) {
        return new CustomerPrivateResponse(
                customer.getId(),
                customer.getFirstName(),
                customer.getLastName(),
                customer.getEmail(),
                customer.isEmailVerified(),
                customer.getPhone(),
                customer.getStatus(),
                customer.getCreatedAt(),
                customer.getUpdatedAt(),
                customer.getLastLoginAt());
    }
}
