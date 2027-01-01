package com.sanaaty.sanaaty_back_end.contact.controller;

import com.sanaaty.sanaaty_back_end.auth.dto.response.AuthOperationResponse;
import com.sanaaty.sanaaty_back_end.contact.dto.request.ContactMessageRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/contact")
public class PublicContactController {

    private static final Logger LOGGER = LoggerFactory.getLogger(PublicContactController.class);

    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final String contactEmail;

    public PublicContactController(
            JavaMailSender mailSender,
            @Value("${app.mail.from}") String fromAddress,
            @Value("${app.contact.email:sana3ty.inc@gmail.com}") String contactEmail) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
        this.contactEmail = contactEmail;
    }

    @PostMapping
    public ResponseEntity<AuthOperationResponse> sendMessage(@Valid @RequestBody ContactMessageRequest request) {
        String subjectText = (request.subject() != null && !request.subject().isBlank())
                ? request.subject().trim()
                : "Message depuis le site Sana3ty";

        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(fromAddress);
        mail.setTo(contactEmail);
        mail.setReplyTo(request.email().trim());
        mail.setSubject("[Sana3ty Contact] " + subjectText);
        mail.setText(
                "Nom : " + request.name().trim() + "\n"
                + "E-mail : " + request.email().trim() + "\n\n"
                + request.message().trim()
        );

        try {
            mailSender.send(mail);
        } catch (MailException exception) {
            LOGGER.error("Contact email delivery failed ({})", exception.getClass().getSimpleName());
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "L'envoi de l'e-mail est momentanément indisponible. Veuillez réessayer plus tard.");
        }

        return ResponseEntity.ok(new AuthOperationResponse("Votre message a bien été envoyé."));
    }
}
