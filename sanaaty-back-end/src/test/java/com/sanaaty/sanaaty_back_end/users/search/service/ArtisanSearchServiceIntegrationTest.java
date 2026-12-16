package com.sanaaty.sanaaty_back_end.users.search.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.trades.repository.SpecialtyRepository;
import com.sanaaty.sanaaty_back_end.trades.repository.TradeRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOfferedService;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;

@SpringBootTest
@Transactional
class ArtisanSearchServiceIntegrationTest {

    @Autowired
    private ArtisanRepository artisanRepository;

    @Autowired
    private TradeRepository tradeRepository;

    @Autowired
    private SpecialtyRepository specialtyRepository;

    @Autowired
    private ArtisanSearchService artisanSearchService;

    @Test
    void combinesTradeSpecialtyKeywordAndPartialCityFiltersForActiveAccounts() {
        Trade trade = createTrade();
        Specialty specialty = createSpecialty(trade);
        Artisan matches = createArtisan(
                "Amira", "Alpha", UserStatus.ACTIVE, trade, specialty, "Tunis",
                "Repair", "Cabinet restoration service");
        createArtisan(
                "Samir", "Beta", UserStatus.ACTIVE, trade, specialty, "Sfax",
                "Repair", "Cabinet restoration service");
        createArtisan(
                "Inactive", "Profile", UserStatus.INACTIVE, trade, specialty, "Tunis",
                "Repair", "Cabinet restoration service");

        ArtisanSearchPageResponse response = artisanSearchService.search(
                trade.getId(), specialty.getId(), "RESTORATION", "uni", 0, 20);

        assertEquals(1, response.totalElements());
        assertEquals(1, response.content().size());
        assertEquals(matches.getId(), response.content().get(0).id());
        assertEquals("Tunis", response.content().get(0).serviceAreas().get(0).city());
    }

    @Test
    void returnsStablePagesAndExcludesInactiveAccounts() {
        Trade trade = createTrade();
        Specialty specialty = createSpecialty(trade);
        Artisan first = createArtisan(
                "Amira", "Alpha", UserStatus.ACTIVE, trade, specialty, "Tunis", "Repair", "Furniture");
        Artisan second = createArtisan(
                "Samir", "Beta", UserStatus.ACTIVE, trade, specialty, "Sfax", "Repair", "Furniture");
        createArtisan(
                "Inactive", "Profile", UserStatus.INACTIVE, trade, specialty, "Tunis", "Repair", "Furniture");

        ArtisanSearchPageResponse firstPage = artisanSearchService.search(
                null, null, null, null, 0, 1);
        ArtisanSearchPageResponse secondPage = artisanSearchService.search(
                null, null, null, null, 1, 1);

        assertEquals(2, firstPage.totalElements());
        assertEquals(2, firstPage.totalPages());
        assertEquals(first.getId(), firstPage.content().get(0).id());
        assertTrue(firstPage.hasNext());
        assertEquals(second.getId(), secondPage.content().get(0).id());
        assertTrue(secondPage.last());
        assertFalse(secondPage.hasNext());
    }

    @Test
    void ranksNameMatchesAheadOfServiceDescriptionMatches() {
        Trade trade = createTrade();
        Specialty specialty = createSpecialty(trade);
        Artisan serviceMatch = createArtisan(
                "Zara", "Alpha", UserStatus.ACTIVE, trade, specialty, "Tunis",
                "Repair", "Restoration of cabinets");
        Artisan nameMatch = createArtisan(
                "Restoration", "Beta", UserStatus.ACTIVE, trade, specialty, "Tunis",
                "Furniture repair", "Custom work");

        ArtisanSearchPageResponse firstPage = artisanSearchService.search(
                null, null, "restoration", null, 0, 1);
        ArtisanSearchPageResponse secondPage = artisanSearchService.search(
                null, null, "restoration", null, 1, 1);

        assertEquals(nameMatch.getId(), firstPage.content().get(0).id());
        assertEquals(serviceMatch.getId(), secondPage.content().get(0).id());
    }

    @Test
    void rejectsPageOutsideSupportedLimits() {
        ResponseStatusException negativePage = assertThrows(
                ResponseStatusException.class,
                () -> artisanSearchService.search(null, null, null, null, -1, 20));
        ResponseStatusException oversizedPage = assertThrows(
                ResponseStatusException.class,
                () -> artisanSearchService.search(null, null, null, null, 0, 101));

        assertEquals(HttpStatus.BAD_REQUEST, negativePage.getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, oversizedPage.getStatusCode());
    }

    private Trade createTrade() {
        Trade trade = new Trade();
        trade.setName("Carpentry " + UUID.randomUUID());
        return tradeRepository.saveAndFlush(trade);
    }

    private Specialty createSpecialty(Trade trade) {
        Specialty specialty = new Specialty();
        specialty.setTrade(trade);
        specialty.setName("Cabinetmaking");
        return specialtyRepository.saveAndFlush(specialty);
    }

    private Artisan createArtisan(
            String firstName,
            String lastName,
            UserStatus status,
            Trade trade,
            Specialty specialty,
            String city,
            String serviceName,
            String serviceDescription) {
        Artisan artisan = new Artisan();
        artisan.setFirstName(firstName);
        artisan.setLastName(lastName);
        artisan.setPhone("+216" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        artisan.setPasswordHash("encoded-test-password");
        artisan.setStatus(status);
        artisan.setTrade(trade);
        artisan.setSpecialties(Set.of(specialty));

        ArtisanOfferedService service = new ArtisanOfferedService();
        service.setArtisan(artisan);
        service.setName(serviceName);
        service.setDescription(serviceDescription);
        artisan.getServices().add(service);

        ArtisanServiceArea area = new ArtisanServiceArea();
        area.setArtisan(artisan);
        area.setCity(city);
        area.setArea("Centre");
        artisan.getServiceAreas().add(area);

        return artisanRepository.saveAndFlush(artisan);
    }
}
