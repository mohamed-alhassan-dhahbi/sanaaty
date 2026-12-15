package com.sanaaty.sanaaty_back_end.users.dto.response;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.Arrays;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;

class PublicProfileResponseTest {

    @Test
    void artisanPublicResponseOmitsPrivateContacts() {
        Artisan artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setFirstName("Amira");
        artisan.setLastName("Ben Ali");
        artisan.setEmail("private@example.test");
        artisan.setPhone("+21612345678");

        ArtisanPublicResponse response = ArtisanPublicResponse.from(artisan);

        assertEquals(artisan.getId(), response.id());
        assertFalse(hasPrivateContactFields(ArtisanPublicResponse.class));
    }

    private boolean hasPrivateContactFields(Class<?> responseType) {
        return Arrays.stream(responseType.getRecordComponents())
                .anyMatch(component -> component.getName().equals("phone") || component.getName().equals("email"));
    }
}
