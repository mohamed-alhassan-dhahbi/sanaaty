package com.sanaaty.sanaaty_back_end.contact.controller;

import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.contact.dto.response.ContactResponse;
import com.sanaaty.sanaaty_back_end.contact.service.ContactService;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping("/artisans/{artisanId}/contact")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<ContactResponse> getArtisanContact(
            Authentication authentication,
            @PathVariable UUID artisanId) {
        return noStore(contactService.getArtisanContact(authentication, artisanId));
    }

    @GetMapping("/shops/{shopId}/contact")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<ContactResponse> getShopContact(
            Authentication authentication,
            @PathVariable UUID shopId) {
        return noStore(contactService.getShopContact(authentication, shopId));
    }

    @GetMapping("/products/{productId}/contact")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<ContactResponse> getProductContact(
            Authentication authentication,
            @PathVariable UUID productId) {
        return noStore(contactService.getProductContact(authentication, productId));
    }

    private ResponseEntity<ContactResponse> noStore(ContactResponse body) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(body);
    }
}
