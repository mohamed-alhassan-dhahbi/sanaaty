package com.sanaaty.sanaaty_back_end.users.dto.response;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Arrays;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogItemResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;

class PublicProfileResponseTest {

    @Test
    void publicResponsesOmitPrivateContacts() {
        assertFalse(hasPrivateContactFields(ArtisanPublicResponse.class));
        assertFalse(hasPrivateContactFields(ShopPublicResponse.class));
        assertFalse(hasPrivateContactFields(ProductDetailResponse.class));
        assertFalse(hasPrivateContactFields(ProductCatalogItemResponse.class));
    }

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

    @Test
    void artisanPublicResponseIncludesOnlyActiveTradeAndSpecialties() {
        Artisan artisan = new Artisan();
        Trade trade = new Trade();
        trade.setId(UUID.randomUUID());
        trade.setName("Carpentry");
        trade.setActive(true);

        Specialty activeSpecialty = specialty(trade, "Cabinetmaking", true);
        Specialty inactiveSpecialty = specialty(trade, "Wood carving", false);
        Trade otherTrade = new Trade();
        otherTrade.setId(UUID.randomUUID());
        otherTrade.setActive(true);
        Specialty specialtyFromOtherTrade = specialty(otherTrade, "Masonry", true);
        artisan.setTrade(trade);
        artisan.setSpecialties(Set.of(activeSpecialty, inactiveSpecialty, specialtyFromOtherTrade));

        ArtisanPublicResponse response = ArtisanPublicResponse.from(artisan);

        assertEquals("Carpentry", response.trade().name());
        assertEquals(1, response.specialties().size());
        assertEquals("Cabinetmaking", response.specialties().get(0).name());

        trade.setActive(false);
        ArtisanPublicResponse inactiveTradeResponse = ArtisanPublicResponse.from(artisan);

        assertNull(inactiveTradeResponse.trade());
        assertEquals(0, inactiveTradeResponse.specialties().size());
    }

    private boolean hasPrivateContactFields(Class<?> responseType) {
        return Arrays.stream(responseType.getRecordComponents())
                .anyMatch(component -> component.getName().equals("phone")
                        || component.getName().equals("whatsapp")
                        || component.getName().equals("whatsappUrl")
                        || component.getName().equals("email")
                        || component.getName().equals("address")
                        || component.getName().equals("latitude")
                        || component.getName().equals("longitude")
                        || component.getName().equals("location")
                        || component.getName().equals("passwordHash"));
    }

    private Specialty specialty(Trade trade, String name, boolean active) {
        Specialty specialty = new Specialty();
        specialty.setId(UUID.randomUUID());
        specialty.setTrade(trade);
        specialty.setName(name);
        specialty.setActive(active);
        return specialty;
    }
}
