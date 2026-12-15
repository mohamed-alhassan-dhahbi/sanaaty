package com.sanaaty.sanaaty_back_end.users.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.users.dto.request.UpdateProfileRequest;
import com.sanaaty.sanaaty_back_end.users.dto.response.PrivateProfileResponse;
import com.sanaaty.sanaaty_back_end.users.service.UserProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users/me")
public class UserProfileController {

    private final UserProfileService userProfileService;

    public UserProfileController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    @GetMapping
    public ResponseEntity<PrivateProfileResponse> getMyProfile(Authentication authentication) {
        return ResponseEntity.ok(userProfileService.getMyProfile(authentication));
    }

    @PatchMapping
    public ResponseEntity<PrivateProfileResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userProfileService.updateMyProfile(authentication, request));
    }

    @PatchMapping("/deactivate")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN', 'SELLER')")
    public ResponseEntity<Void> deactivateMyAccount(Authentication authentication) {
        userProfileService.deactivateMyAccount(authentication);
        return ResponseEntity.noContent().build();
    }
}
