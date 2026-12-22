package com.sanaaty.sanaaty_back_end.shops.dto.response;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.Arrays;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;

class ShopPublicResponseTest {

    @Test
    void shopPublicResponseOmitsPrivateLocationAndContacts() {
        Shop shop = new Shop();
        shop.setId(UUID.randomUUID());
        shop.setTradeName("Atelier Sana");
        shop.setAddress("Private street address");
        shop.setPublicAddress("Centre Ville, Tunis");
        shop.setCity("Tunis");
        shop.setLatitude(36.8065);
        shop.setLongitude(10.1815);
        shop.setPhone("+21612345678");

        ShopPublicResponse response = ShopPublicResponse.from(shop);

        assertEquals(shop.getId(), response.id());
        assertEquals("Centre Ville, Tunis", response.publicAddress());
        assertFalse(Arrays.stream(ShopPublicResponse.class.getRecordComponents())
                .anyMatch(component -> component.getName().equals("phone")
                        || component.getName().equals("email")
                        || component.getName().equals("address")
                        || component.getName().equals("latitude")
                        || component.getName().equals("longitude")
                        || component.getName().equals("location")));
    }
}
