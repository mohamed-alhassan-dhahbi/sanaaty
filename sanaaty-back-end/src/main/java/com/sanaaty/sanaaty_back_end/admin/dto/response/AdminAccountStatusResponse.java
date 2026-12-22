package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public record AdminAccountStatusResponse(
        String accountType,
        UUID id,
        UserStatus status) {
}
