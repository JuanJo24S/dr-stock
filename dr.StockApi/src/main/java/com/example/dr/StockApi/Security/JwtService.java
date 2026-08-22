package com.example.dr.StockApi.Security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;
import java.util.Map;
import java.util.function.Function;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    /** Secreto por defecto de desarrollo, versionado en el repositorio. */
    private static final String DEV_SECRET =
            "dev-only-secret-key-change-me-before-deploying-to-prod-0123456789";

    /**
     * Longitud mínima aceptada para el secreto. No la impone HS512 —la clave
     * se deriva y siempre queda de 512 bits— sino el sentido común: por debajo
     * de esto el secreto es adivinable por fuerza bruta.
     */
    private static final int MIN_SECRET_LENGTH = 32;

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMs
    ) {
        if (secret == null || secret.length() < MIN_SECRET_LENGTH) {
            throw new IllegalStateException(
                    "JWT_SECRET debe tener al menos " + MIN_SECRET_LENGTH +
                    " caracteres. Longitud actual: " + (secret == null ? 0 : secret.length()) + "."
            );
        }

        if (DEV_SECRET.equals(secret)) {
            log.warn("=================================================================");
            log.warn("ATENCION: se esta usando el JWT_SECRET de desarrollo, que esta");
            log.warn("publicado en el repositorio. Cualquiera puede falsificar tokens.");
            log.warn("Definir la variable de entorno JWT_SECRET antes de exponer la API.");
            log.warn("=================================================================");
        }

        this.key = Keys.hmacShaKeyFor(deriveHs512Key(secret));
        this.expirationMs = expirationMs;
    }

    /**
     * Deriva una clave de 512 bits a partir del secreto.
     *
     * Antes se usaban los bytes crudos, lo que obligaba a que el secreto
     * tuviera 64 caracteres o más: con menos, JJWT degradaba en silencio a un
     * algoritmo más débil. Derivando con SHA-512 siempre se obtienen los 64
     * bytes exactos que pide HS512, así que el secreto puede tener cualquier
     * longitud sin que la firma se debilite.
     *
     * El charset se fija de forma explícita: con el del sistema, la misma
     * cadena podría producir claves distintas en máquinas distintas y los
     * tokens dejarían de validar al desplegar.
     */
    private static byte[] deriveHs512Key(String secret) {
        try {
            return MessageDigest.getInstance("SHA-512")
                    .digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-512 no esta disponible en esta JVM", e);
        }
    }

    public String generateToken(Integer accountId, String userName, String role) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(userName)
                .claims(Map.of("id", accountId, "role", role))
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    public String extractUserName(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public String extractRole(String token) {
        return extractClaim(token, claims -> claims.get("role", String.class));
    }

    public boolean isTokenValid(String token) {
        try {
            return !isTokenExpired(token);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean isTokenExpired(String token) {
        return extractClaim(token, Claims::getExpiration).before(new Date());
    }

    private <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return claimsResolver.apply(claims);
    }
}
