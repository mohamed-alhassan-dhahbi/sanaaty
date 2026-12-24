package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public record AdminCustomerResponse(
        UUID id,
        String firstName,
        String lastName,
        String email,
        String phone,
        boolean emailVerified,
        UserStatus status,
        Instant createdAt,
        Instant lastLoginAt) {

    public static AdminCustomerResponse from(Customer customer) {
        return new AdminCustomerResponse(
                customer.getId(),
                customer.getFirstName(),
                customer.getLastName(),
                customer.getEmail(),
                customer.getPhone(),
                customer.isEmailVerified(),
                customer.getStatus(),
                customer.getCreatedAt(),
                customer.getLastLoginAt());
    }
}
