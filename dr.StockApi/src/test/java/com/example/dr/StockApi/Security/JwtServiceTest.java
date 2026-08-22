package com.example.dr.StockApi.Security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    /** 65 caracteres: HS512 exige al menos 64. */
    private static final String SECRET =
            "test-secret-key-with-at-least-64-bytes-for-hs512-0123456789abcdef";

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, 3600000L);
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
        JwtService shortLivedJwtService = new JwtService(SECRET, -1000L);
        String token = shortLivedJwtService.generateToken(1, "admin", "Admin");

        assertFalse(shortLivedJwtService.isTokenValid(token));
    }

    @Test
    void isTokenValidReturnsFalseForGarbageToken() {
        assertFalse(jwtService.isTokenValid("not-a-real-token"));
    }

    @Test
    void rejectsSecretTooShortForHs512() {
        // Sin esta validación, JJWT degradaría en silencio a un algoritmo más
        // débil (HS256/HS384) en lugar de firmar con HS512.
        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> new JwtService("demasiado-corto", 3600000L)
        );

        assertTrue(error.getMessage().contains("64"));
    }
}
