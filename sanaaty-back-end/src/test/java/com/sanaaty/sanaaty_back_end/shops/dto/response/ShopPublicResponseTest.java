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
        shop.setPhone("+21612345678");

        ShopPublicResponse response = ShopPublicResponse.from(shop);

        assertEquals(shop.getId(), response.id());
        assertFalse(Arrays.stream(ShopPublicResponse.class.getRecordComponents())
                .anyMatch(component -> component.getName().equals("phone")
                        || component.getName().equals("email")
                        || component.getName().equals("address")));
    }
}
