package com.famora.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final SecretKey key;
    private final long expirationMs;
    private final long rememberExpirationMs;

    public JwtTokenProvider(
            @Value("${famora.jwt.secret}") String secret,
            @Value("${famora.jwt.expiration-ms:86400000}") long expirationMs,
            @Value("${famora.jwt.remember-expiration-ms:2592000000}") long rememberExpirationMs) {
        byte[] keyBytes;
        try {
            keyBytes = Decoders.BASE64.decode(secret);
            if (keyBytes.length < 32) {
                keyBytes = secret.getBytes(StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        }
        this.key = Keys.hmacShaKeyFor(ensureMinLength(keyBytes));
        this.expirationMs = expirationMs;
        this.rememberExpirationMs = rememberExpirationMs;
    }

    private byte[] ensureMinLength(byte[] input) {
        if (input.length >= 32) return input;
        byte[] padded = new byte[32];
        for (int i = 0; i < 32; i++) {
            padded[i] = input[i % input.length];
        }
        return padded;
    }

    public String generateToken(Long userId, String email, Long familyId, String role, boolean rememberMe) {
        Date now = new Date();
        long ttl = rememberMe ? rememberExpirationMs : expirationMs;
        Date expiry = new Date(now.getTime() + ttl);

        var builder = Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("email", email)
                .claim("role", role != null ? role : "MEMBER")
                .issuedAt(now)
                .expiration(expiry);
        if (familyId != null) {
            builder.claim("familyId", familyId);
        }
        return builder.signWith(key).compact();
    }

    public Long getUserIdFromToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return Long.parseLong(claims.getSubject());
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }
}
