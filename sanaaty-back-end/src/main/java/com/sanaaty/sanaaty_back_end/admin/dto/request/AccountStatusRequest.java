package com.sanaaty.sanaaty_back_end.admin.dto.request;

import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

import jakarta.validation.constraints.NotNull;

public record AccountStatusRequest(@NotNull UserStatus status) {
}
