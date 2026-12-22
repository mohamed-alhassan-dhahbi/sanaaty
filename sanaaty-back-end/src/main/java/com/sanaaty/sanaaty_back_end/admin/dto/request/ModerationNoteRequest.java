package com.sanaaty.sanaaty_back_end.admin.dto.request;

import jakarta.validation.constraints.Size;

public record ModerationNoteRequest(@Size(max = 1000) String note) {
}
