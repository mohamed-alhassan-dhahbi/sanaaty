package com.sanaaty.sanaaty_back_end.users.profile.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.trades.repository.SpecialtyRepository;
import com.sanaaty.sanaaty_back_end.trades.repository.TradeRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanOpeningHourRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanProfileRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceAreaRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceRequest;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;

class ArtisanProfileServiceTest {

    private static final String PHONE = "+21612345678";

    private ArtisanRepository artisanRepository;
    private TradeRepository tradeRepository;
    private SpecialtyRepository specialtyRepository;
    private ArtisanProfileService service;
    private Artisan artisan;
    private Trade trade;
    private Authentication authentication;

    @BeforeEach
    void setUp() {
        artisanRepository = mock(ArtisanRepository.class);
        tradeRepository = mock(TradeRepository.class);
        specialtyRepository = mock(SpecialtyRepository.class);
        service = new ArtisanProfileService(artisanRepository, tradeRepository, specialtyRepository);

        artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setPhone(PHONE);
        artisan.setVerified(VerificationStatus.PENDING);
        authentication = new UsernamePasswordAuthenticationToken(PHONE, "unused");
        when(artisanRepository.findByPhone(PHONE)).thenReturn(Optional.of(artisan));

        trade = new Trade();
        trade.setId(UUID.randomUUID());
        trade.setName("Carpentry");
        trade.setActive(true);
        when(tradeRepository.findByIdAndActiveTrue(trade.getId())).thenReturn(Optional.of(trade));
    }

    @Test
    void artisanCanReplaceOwnProfileDetailsWithoutChangingVerificationStatus() {
        Specialty specialty = new Specialty();
        specialty.setId(UUID.randomUUID());
        specialty.setTrade(trade);
        specialty.setName("Cabinetmaking");
        specialty.setActive(true);
        when(specialtyRepository.findAllByIdInAndTrade_IdAndActiveTrue(
                Set.of(specialty.getId()), trade.getId()))
                .thenReturn(List.of(specialty));
        when(artisanRepository.saveAndFlush(artisan)).thenReturn(artisan);

        var response = service.updateMyProfile(authentication, request(
                List.of(specialty.getId()),
                List.of(new ArtisanServiceRequest("  Kitchen fitting  ", "Custom cabinets")),
                List.of(new ArtisanServiceAreaRequest(" Tunis ", " La Marsa ")),
                List.of(new ArtisanOpeningHourRequest(
                        DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(17, 0)))));

        assertEquals(artisan.getId(), response.artisanId());
        assertEquals("Carpentry", response.trade().name());
        assertEquals("Cabinetmaking", response.specialties().get(0).name());
        assertEquals("Kitchen fitting", response.services().get(0).name());
        assertEquals("Tunis", response.serviceAreas().get(0).city());
        assertEquals("La Marsa", response.serviceAreas().get(0).area());
        assertEquals(DayOfWeek.MONDAY, response.openingHours().get(0).dayOfWeek());
        assertEquals(VerificationStatus.PENDING, response.verificationStatus());
        verify(artisanRepository).saveAndFlush(artisan);
    }

    @Test
    void rejectsSpecialtiesThatAreNotActiveInSelectedTrade() {
        UUID specialtyId = UUID.randomUUID();
        when(specialtyRepository.findAllByIdInAndTrade_IdAndActiveTrue(
                Set.of(specialtyId), trade.getId()))
                .thenReturn(List.of());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateMyProfile(authentication, request(
                        List.of(specialtyId), List.of(), List.of(), List.of())));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(artisanRepository, never()).saveAndFlush(any(Artisan.class));
    }

    @Test
    void rejectsDuplicateDaysAndInvalidOpeningIntervals() {
        ResponseStatusException duplicateDayException = assertThrows(
                ResponseStatusException.class,
                () -> service.updateMyProfile(authentication, request(
                        List.of(),
                        List.of(),
                        List.of(),
                        List.of(
                                new ArtisanOpeningHourRequest(
                                        DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(12, 0)),
                                new ArtisanOpeningHourRequest(
                                        DayOfWeek.MONDAY, LocalTime.of(13, 0), LocalTime.of(17, 0))))));

        assertEquals(HttpStatus.BAD_REQUEST, duplicateDayException.getStatusCode());

        ResponseStatusException invalidIntervalException = assertThrows(
                ResponseStatusException.class,
                () -> service.updateMyProfile(authentication, request(
                        List.of(),
                        List.of(),
                        List.of(),
                        List.of(new ArtisanOpeningHourRequest(
                                DayOfWeek.TUESDAY, LocalTime.of(17, 0), LocalTime.of(9, 0))))));

        assertEquals(HttpStatus.BAD_REQUEST, invalidIntervalException.getStatusCode());
        verify(artisanRepository, never()).saveAndFlush(any(Artisan.class));
    }

    @Test
    void adminCanUpdateVerificationStatus() {
        when(artisanRepository.findById(artisan.getId())).thenReturn(Optional.of(artisan));
        when(artisanRepository.saveAndFlush(artisan)).thenReturn(artisan);

        var response = service.updateVerificationStatus(artisan.getId(), VerificationStatus.APPROVED);

        assertEquals(VerificationStatus.APPROVED, artisan.getVerified());
        assertEquals(VerificationStatus.APPROVED, response.verificationStatus());
    }

    @Test
    void publicProfileIsReturnedOnlyForActiveArtisans() {
        artisan.setStatus(UserStatus.ACTIVE);
        when(artisanRepository.findByIdAndStatus(artisan.getId(), UserStatus.ACTIVE))
                .thenReturn(Optional.of(artisan));

        var response = service.getPublicProfile(artisan.getId());

        assertEquals(artisan.getId(), response.id());
        verify(artisanRepository).findByIdAndStatus(artisan.getId(), UserStatus.ACTIVE);
    }

    @Test
    void inactiveArtisanHasNoPublicProfile() {
        when(artisanRepository.findByIdAndStatus(artisan.getId(), UserStatus.ACTIVE))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.getPublicProfile(artisan.getId()));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    private ArtisanProfileRequest request(
            List<UUID> specialtyIds,
            List<ArtisanServiceRequest> services,
            List<ArtisanServiceAreaRequest> serviceAreas,
            List<ArtisanOpeningHourRequest> openingHours) {
        return new ArtisanProfileRequest(
                trade.getId(), specialtyIds, services, serviceAreas, openingHours);
    }
}
