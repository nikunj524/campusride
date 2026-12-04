package com.campusride.bookingservice.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.time.Instant;

@Component
public class JwtUtil {

    private final SecretKey signingKey;

    public JwtUtil(@Value("${app.jwt.secret}") String base64Secret) {
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(base64Secret));
    }

    public AuthenticatedUser extractUser(String token) {
        Claims claims = parseClaims(token);
        Number userId = claims.get("userId", Number.class);
        String role = claims.get("activeRole", String.class);
        if (userId == null || role == null) {
            throw new IllegalArgumentException("JWT is missing required user claims");
        }
        return new AuthenticatedUser(userId.longValue(), claims.getSubject(), role);
    }

    public boolean isTokenValid(String token, AuthenticatedUser user) {
        return user.email().equals(parseClaims(token).getSubject()) && !isTokenExpired(token);
    }

    /**
     * Creates a short-lived identity used solely by Booking Service to request
     * the restricted ride-summary endpoint.  It is not a user or admin token.
     */
    public String createBookingServiceToken() {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject("booking-service")
                .claim("userId", 0L)
                .claim("activeRole", "BOOKING_SERVICE")
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(60)))
                .signWith(signingKey)
                .compact();
    }

    private boolean isTokenExpired(String token) {
        return parseClaims(token).getExpiration().before(new Date());
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
