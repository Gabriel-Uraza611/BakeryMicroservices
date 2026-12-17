package com.bakery.userservice.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.bakery.userservice.entity.Role;
import com.bakery.userservice.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;

class JwtServiceTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef";

    @Test
    void generateTokenIncludesUserClaimsAndDecodesWithSameSecret() {
        JwtService jwtService = new JwtService(SECRET, 60);
        Role role = new Role("ADMIN");
        role.setId(1L);
        User user = new User("Test Admin", "tester", "hash", role);
        user.setId(42L);

        String token = jwtService.generateToken(user);
        Jwt decoded = jwtService.decode(token);

        assertEquals("tester", decoded.getSubject());
        assertEquals("ADMIN", decoded.getClaimAsString("role"));
        assertEquals(42L, ((Number) decoded.getClaim("uid")).longValue());
        assertEquals(3600L, jwtService.getExpirationSeconds());
        assertTrue(decoded.getExpiresAt().isAfter(decoded.getIssuedAt()));
    }

    @Test
    void rejectsTokenSignedWithDifferentSecret() {
        JwtService issuer = new JwtService(SECRET, 60);
        JwtService verifier = new JwtService("fedcba9876543210fedcba9876543210", 60);
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        user.setId(7L);

        String token = issuer.generateToken(user);

        assertThrows(JwtException.class, () -> verifier.decode(token));
    }

    @Test
    void rejectsSecretShorterThan32Bytes() {
        assertThrows(IllegalArgumentException.class, () -> new JwtService("short-secret", 60));
    }
}
