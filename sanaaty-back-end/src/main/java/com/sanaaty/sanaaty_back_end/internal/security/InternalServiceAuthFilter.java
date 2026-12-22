package com.sanaaty.sanaaty_back_end.internal.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class InternalServiceAuthFilter extends OncePerRequestFilter {

    public static final String HEADER_NAME = "X-Internal-Service-Key";
    public static final String INTERNAL_SERVICE_ROLE = "ROLE_INTERNAL_SERVICE";

    private final byte[] expectedKeyBytes;

    public InternalServiceAuthFilter(@Value("${app.internal.api-key:}") String configuredApiKey) {
        this.expectedKeyBytes = (configuredApiKey == null || configuredApiKey.isBlank())
                ? new byte[0]
                : configuredApiKey.trim().getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String path = request.getServletPath();
        String effectivePath = (path != null && !path.isEmpty()) ? path : uri;
        return effectivePath == null || !effectivePath.startsWith("/api/internal/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        // Fail closed when no internal service key is configured.
        if (expectedKeyBytes.length == 0) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Internal service authentication is not configured.");
            return;
        }

        String provided = request.getHeader(HEADER_NAME);
        if (provided == null || provided.isBlank()) {
            filterChain.doFilter(request, response);
            return;
        }

        byte[] providedBytes = provided.trim().getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expectedKeyBytes, providedBytes)) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid internal service credentials.");
            return;
        }

        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        "sanaaty-ai-service",
                        null,
                        List.of(new SimpleGrantedAuthority(INTERNAL_SERVICE_ROLE)));
        SecurityContextHolder.getContext().setAuthentication(authentication);
        filterChain.doFilter(request, response);
    }
}
