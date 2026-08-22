package com.example.dr.StockApi.Security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = "test-secret-key-for-jwt-service-unit-tests";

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
    void acceptsA256BitBase64Secret() {
        // 44 caracteres: el formato que producen los generadores de secretos
        // (256 bits en base64). La clave se deriva a 512 bits, así que firma
        // con HS512 igual que un secreto más largo.
        String generated = "Qk9zVGhpc0lzQTI1NkJpdEJhc2U2NFNlY3JldEFBQQ==";
        assertEquals(44, generated.length());

        JwtService service = new JwtService(generated, 3600000L);
        String token = service.generateToken(7, "operador", "User");

        assertEquals("operador", service.extractUserName(token));
        assertTrue(service.isTokenValid(token));
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        String token = jwtService.generateToken(1, "admin", "Admin");
        JwtService otherService = new JwtService("un-secreto-completamente-distinto-del-otro", 3600000L);

        assertFalse(otherService.isTokenValid(token));
    }

    @Test
    void rejectsSecretThatIsTooShort() {
        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> new JwtService("demasiado-corto", 3600000L)
        );

        assertTrue(error.getMessage().contains("32"));
    }
}
