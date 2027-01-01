package com.sanaaty.sanaaty_back_end.users.profile.service;

import java.time.DayOfWeek;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.geo.validation.GeoCoordinateValidator;
import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.trades.repository.SpecialtyRepository;
import com.sanaaty.sanaaty_back_end.trades.repository.TradeRepository;
import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanOpeningHourRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanProfileRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceAreaRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanServiceRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanProfileResponse;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOpeningHour;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOfferedService;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;

@Service
public class ArtisanProfileService {

    private final ArtisanRepository artisanRepository;
    private final TradeRepository tradeRepository;
    private final SpecialtyRepository specialtyRepository;

    public ArtisanProfileService(
            ArtisanRepository artisanRepository,
            TradeRepository tradeRepository,
            SpecialtyRepository specialtyRepository) {
        this.artisanRepository = artisanRepository;
        this.tradeRepository = tradeRepository;
        this.specialtyRepository = specialtyRepository;
    }

    @Transactional(readOnly = true)
    public ArtisanProfileResponse getMyProfile(Authentication authentication) {
        return ArtisanProfileResponse.from(findCurrentArtisan(authentication));
    }

    @Transactional(readOnly = true)
    public ArtisanPublicResponse getPublicProfile(UUID artisanId) {
        Artisan artisan = artisanRepository.findByIdAndStatus(artisanId, UserStatus.ACTIVE)
                .orElseThrow(() -> notFound("Artisan profile not found."));
        return ArtisanPublicResponse.from(artisan);
    }

    @Transactional
    public ArtisanProfileResponse updateMyProfile(
            Authentication authentication,
            ArtisanProfileRequest request) {
        Artisan artisan = findCurrentArtisan(authentication);
        applyProfileDetails(artisan, request);

        try {
            return ArtisanProfileResponse.from(artisanRepository.saveAndFlush(artisan));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The profile conflicts with an existing catalog entry.", exception);
        }
    }

    public void applyProfileDetails(Artisan artisan, ArtisanProfileRequest request) {
        Trade trade = tradeRepository.findByIdAndActiveTrue(request.tradeId())
                .orElseThrow(() -> notFound("Active trade not found."));

        Set<UUID> specialtyIds = new HashSet<>(request.specialtyIds());
        if (specialtyIds.size() != request.specialtyIds().size()) {
            throw badRequest("A specialty may only be selected once.");
        }

        List<Specialty> specialties = specialtyIds.isEmpty()
                ? List.of()
                : specialtyRepository.findAllByIdInAndTrade_IdAndActiveTrue(specialtyIds, trade.getId());
        if (specialties.size() != specialtyIds.size()) {
            throw badRequest("Every specialty must be active and belong to the selected trade.");
        }

        validateRequest(request);
        artisan.setTrade(trade);
        artisan.setLatitude(request.latitude());
        artisan.setLongitude(request.longitude());
        artisan.getSpecialties().clear();
        artisan.getSpecialties().addAll(specialties);
        replaceServices(artisan, request.services());
        replaceServiceAreas(artisan, request.serviceAreas());
        replaceOpeningHours(artisan, request.openingHours());
    }

    @Transactional
    public ArtisanVerificationStatusResponse updateVerificationStatus(
            UUID artisanId,
            VerificationStatus verificationStatus) {
        Artisan artisan = artisanRepository.findById(artisanId)
                .orElseThrow(() -> notFound("Artisan not found."));
        artisan.setVerified(verificationStatus);
        return ArtisanVerificationStatusResponse.from(artisanRepository.saveAndFlush(artisan));
    }

    private void validateRequest(ArtisanProfileRequest request) {
        GeoCoordinateValidator.validate(request.latitude(), request.longitude());
        ensureUnique(
                request.services().stream().map(service -> normalize(service.name())).toList(),
                "A service name may only appear once.");
        ensureUnique(
                request.serviceAreas().stream()
                        .map(area -> new ServiceAreaKey(normalize(area.city()), normalize(area.area())))
                        .toList(),
                "A service area may only appear once.");
        ensureUnique(
                request.openingHours().stream().map(ArtisanOpeningHourRequest::dayOfWeek).toList(),
                "Only one opening interval may be provided per day.");
        for (ArtisanOpeningHourRequest openingHour : request.openingHours()) {
            if (!openingHour.opensAt().isBefore(openingHour.closesAt())) {
                throw badRequest("Opening time must be earlier than closing time.");
            }
        }
    }

    private void replaceServices(Artisan artisan, List<ArtisanServiceRequest> requests) {
        Map<String, ArtisanOfferedService> existingByName = artisan.getServices().stream()
                .collect(Collectors.toMap(ArtisanOfferedService::getName, Function.identity()));
        Set<String> requestedNames = new HashSet<>();

        for (ArtisanServiceRequest request : requests) {
            String name = normalize(request.name());
            requestedNames.add(name);
            ArtisanOfferedService service = existingByName.get(name);
            if (service == null) {
                service = new ArtisanOfferedService();
                service.setArtisan(artisan);
                service.setName(name);
                artisan.getServices().add(service);
            }
            service.setDescription(request.description());
        }
        artisan.getServices().removeIf(service -> !requestedNames.contains(service.getName()));
    }

    private void replaceServiceAreas(Artisan artisan, List<ArtisanServiceAreaRequest> requests) {
        Map<ServiceAreaKey, ArtisanServiceArea> existingByArea = artisan.getServiceAreas().stream()
                .collect(Collectors.toMap(
                        area -> new ServiceAreaKey(area.getCity(), area.getArea()),
                        Function.identity()));
        Set<ServiceAreaKey> requestedAreas = new HashSet<>();

        for (ArtisanServiceAreaRequest request : requests) {
            ServiceAreaKey key = new ServiceAreaKey(normalize(request.city()), normalize(request.area()));
            requestedAreas.add(key);
            if (!existingByArea.containsKey(key)) {
                ArtisanServiceArea area = new ArtisanServiceArea();
                area.setArtisan(artisan);
                area.setCity(key.city());
                area.setArea(key.area());
                artisan.getServiceAreas().add(area);
            }
        }
        artisan.getServiceAreas().removeIf(area ->
                !requestedAreas.contains(new ServiceAreaKey(area.getCity(), area.getArea())));
    }

    private void replaceOpeningHours(Artisan artisan, List<ArtisanOpeningHourRequest> requests) {
        Map<DayOfWeek, ArtisanOpeningHour> existingByDay = artisan.getOpeningHours().stream()
                .collect(Collectors.toMap(ArtisanOpeningHour::getDayOfWeek, Function.identity()));
        Set<DayOfWeek> requestedDays = new HashSet<>();

        for (ArtisanOpeningHourRequest request : requests) {
            requestedDays.add(request.dayOfWeek());
            ArtisanOpeningHour openingHour = existingByDay.get(request.dayOfWeek());
            if (openingHour == null) {
                openingHour = new ArtisanOpeningHour();
                openingHour.setArtisan(artisan);
                openingHour.setDayOfWeek(request.dayOfWeek());
                artisan.getOpeningHours().add(openingHour);
            }
            openingHour.setOpensAt(request.opensAt());
            openingHour.setClosesAt(request.closesAt());
        }
        artisan.getOpeningHours().removeIf(openingHour -> !requestedDays.contains(openingHour.getDayOfWeek()));
    }

    private void ensureUnique(List<?> values, String message) {
        if (new HashSet<>(values).size() != values.size()) {
            throw badRequest(message);
        }
    }

    private Artisan findCurrentArtisan(Authentication authentication) {
        return artisanRepository.findByIdentifier(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private String normalize(String value) {
        return value.trim();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private record ServiceAreaKey(String city, String area) {
    }
}
