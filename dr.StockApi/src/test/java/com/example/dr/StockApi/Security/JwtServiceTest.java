package com.example.dr.StockApi.Security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService("test-secret-key-at-least-32-bytes-long-for-hs256", 3600000L);
    }

    @Test
    void generatesTokenWithExpectedClaims() {
        String token = jwtService.generateToken(1, "admin", "Admin");

        assertEquals("admin", jwtService.extractUserName(token));
        assertEquals("Admin", jwtService.extractRole(token));
        assertTrue(jwtService.isTokenValid(token));
    }

    @Test
    void tokenIsInvalidIfAlreadyExpired() {
        JwtService shortLivedJwtService = new JwtService("test-secret-key-at-least-32-bytes-long-for-hs256", -1000L);
        String token = shortLivedJwtService.generateToken(1, "admin", "Admin");

        assertFalse(shortLivedJwtService.isTokenValid(token));
    }

    @Test
    void isTokenValidReturnsFalseForGarbageToken() {
        assertFalse(jwtService.isTokenValid("not-a-real-token"));
    }
}
