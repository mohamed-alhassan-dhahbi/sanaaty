package com.sanaaty.sanaaty_back_end.contact.dto.response;

import java.util.UUID;
import java.util.regex.Pattern;

import com.sanaaty.sanaaty_back_end.contact.enums.ContactTargetType;

public record ContactResponse(
        ContactTargetType targetType,
        UUID targetId,
        String phone,
        String whatsappUrl) {

    private static final Pattern FORMATTING_CHARS = Pattern.compile("[\\s().-]+");
    private static final Pattern INTERNATIONAL_DIGITS = Pattern.compile("^[1-9][0-9]{7,14}$");
    private static final Pattern BARE_INTERNATIONAL_DIGITS = Pattern.compile("^[1-9][0-9]{8,14}$");

    public static ContactResponse from(ContactTargetType targetType, UUID targetId, String phone) {
        String normalizedPhone = phone == null || phone.isBlank() ? null : phone.trim();
        return new ContactResponse(
                targetType,
                targetId,
                normalizedPhone,
                buildWhatsappUrl(normalizedPhone));
    }

    private static String buildWhatsappUrl(String phone) {
        if (phone == null) {
            return null;
        }
        String compact = FORMATTING_CHARS.matcher(phone).replaceAll("");
        boolean hasPrefix = false;
        if (compact.startsWith("+")) {
            compact = compact.substring(1);
            hasPrefix = true;
        } else if (compact.startsWith("00")) {
            compact = compact.substring(2);
            hasPrefix = true;
        }

        Pattern validPattern = hasPrefix ? INTERNATIONAL_DIGITS : BARE_INTERNATIONAL_DIGITS;
        if (!validPattern.matcher(compact).matches()) {
            return null;
        }
        return "https://wa.me/" + compact;
    }
}
