package com.sanaaty.sanaaty_back_end.auth.controller;

import com.sanaaty.sanaaty_back_end.auth.dto.request.ArtisanRegistrationRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.CustomerRegistrationRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.EmailAddressRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.LoginRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.ResetPasswordRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.request.VerifyEmailRequest;
import com.sanaaty.sanaaty_back_end.auth.dto.response.AuthOperationResponse;
import com.sanaaty.sanaaty_back_end.auth.dto.response.AuthResponse;
import com.sanaaty.sanaaty_back_end.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String GENERIC_EMAIL_MESSAGE =
            "Si le compte existe, un code à usage unique a été envoyé par e-mail.";

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register/customer")
    public ResponseEntity<AuthOperationResponse> registerCustomer(
            @Valid @RequestBody CustomerRegistrationRequest request) {
        return ResponseEntity.accepted().body(authService.registerCustomer(request));
    }

    @PostMapping("/register/artisan")
    public ResponseEntity<AuthOperationResponse> registerArtisan(
            @Valid @RequestBody ArtisanRegistrationRequest request) {
        return ResponseEntity.accepted().body(authService.registerArtisan(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/email/verify")
    public ResponseEntity<AuthOperationResponse> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        if (!authService.verifyEmail(request)) {
            return ResponseEntity.badRequest()
                    .body(new AuthOperationResponse("Code invalide ou expiré."));
        }
        return ResponseEntity.ok(new AuthOperationResponse("Adresse e-mail vérifiée."));
    }

    @PostMapping("/email/resend")
    public ResponseEntity<AuthOperationResponse> resendEmailVerification(
            @Valid @RequestBody EmailAddressRequest request) {
        authService.resendEmailVerification(request);
        return ResponseEntity.accepted()
                .body(new AuthOperationResponse(GENERIC_EMAIL_MESSAGE));
    }

    @PostMapping("/password/forgot")
    public ResponseEntity<AuthOperationResponse> requestPasswordReset(
            @Valid @RequestBody EmailAddressRequest request) {
        authService.requestPasswordReset(request);
        return ResponseEntity.accepted()
                .body(new AuthOperationResponse(GENERIC_EMAIL_MESSAGE));
    }

    @PostMapping("/password/reset")
    public ResponseEntity<AuthOperationResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        if (!authService.resetPassword(request)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new AuthOperationResponse("Code invalide ou expiré."));
        }
        return ResponseEntity.ok(new AuthOperationResponse("Mot de passe réinitialisé."));
    }
}
