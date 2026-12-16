package com.itprojecthub.backend.security;

import com.itprojecthub.backend.model.AppUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
        @Value("${app.security.jwt.secret:}") String configuredSecret,
        @Value("${app.security.jwt.expiration-ms:28800000}") long expirationMs
    ) {
        this.signingKey = buildSigningKey(configuredSecret);
        this.expirationMs = expirationMs;
    }

    private SecretKey buildSigningKey(String configuredSecret) {
        if (configuredSecret == null || configuredSecret.isBlank()) {
            return Jwts.SIG.HS256.key().build();
        }
        try {
            byte[] hashed = MessageDigest.getInstance("SHA-256")
                .digest(configuredSecret.getBytes(StandardCharsets.UTF_8));
            return Keys.hmacShaKeyFor(hashed);
        } catch (NoSuchAlgorithmException ex) {
            return Jwts.SIG.HS256.key().build();
        }
    }

    public String generateToken(AppUser user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
            .subject(user.getId())
            .claim("tenantId", user.getTenantId())
            .claim("role", user.getRole().name())
            .claim("email", user.getEmail())
            .issuedAt(now)
            .expiration(expiry)
            .signWith(signingKey)
            .compact();
    }

    public Claims parseClaims(String token) throws JwtException {
        return Jwts.parser()
            .verifyWith(signingKey)
            .build()
            .parseSignedClaims(token)
            .getPayload();
    }

    public String extractUserId(String token) {
        return parseClaims(token).getSubject();
    }
}
