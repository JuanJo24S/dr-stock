package com.drstock.shared.security;

import com.drstock.account.application.TokenIssuer;
import com.drstock.account.domain.Account;
import com.drstock.shared.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

/**
 * Emite y valida los JWT de sesión.
 *
 * <p>El token lleva el id de la cuenta y la versión de sus credenciales. El rol no viaja en el
 * token: se lee de la base en cada petición, así no queda vigente un permiso que ya se retiró.
 */
@Component
public class JwtTokenProvider implements TokenIssuer {

    /**
     * Secreto de desarrollo que estuvo publicado en el repositorio. Cualquiera puede firmar tokens
     * con él, así que la aplicación se niega a arrancar si alguien lo sigue usando.
     */
    private static final String LEAKED_DEV_SECRET =
            "dev-only-secret-key-change-me-before-deploying-to-prod-0123456789";

    private static final String VERSION_CLAIM = "ver";

    private final SecretKey key;
    private final Duration expiration;
    private final Clock clock;

    public JwtTokenProvider(AppProperties properties, Clock clock) {
        AppProperties.Jwt jwt = properties.security().jwt();
        if (LEAKED_DEV_SECRET.equals(jwt.secret())) {
            throw new IllegalStateException("JWT_SECRET usa el valor de ejemplo que fue publicado en el repositorio. "
                    + "Genera uno propio, por ejemplo con: openssl rand -base64 48");
        }
        this.key = Keys.hmacShaKeyFor(deriveHs512Key(jwt.secret()));
        this.expiration = jwt.expiration();
        this.clock = clock;
    }

    @Override
    public AccessToken issue(Account account) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(expiration);
        String token = Jwts.builder()
                .subject(String.valueOf(account.id()))
                .claim(VERSION_CLAIM, account.tokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(key, Jwts.SIG.HS512)
                .compact();
        return new AccessToken(token, expiresAt);
    }

    /** Devuelve los datos del token solo si la firma es válida y no venció. */
    public Optional<TokenClaims> parse(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            Integer version = claims.get(VERSION_CLAIM, Integer.class);
            if (version == null) {
                return Optional.empty();
            }
            return Optional.of(new TokenClaims(Integer.valueOf(claims.getSubject()), version));
        } catch (JwtException | IllegalArgumentException e) {
            // Firma inválida, token vencido, mal formado o emitido por la versión anterior (sin id numérico).
            return Optional.empty();
        }
    }

    /**
     * Deriva siempre 64 bytes con SHA-512: HS512 queda con su clave completa sin importar la longitud
     * del secreto, y el charset fijo evita que el mismo secreto dé claves distintas entre máquinas.
     */
    private static byte[] deriveHs512Key(String secret) {
        try {
            return MessageDigest.getInstance("SHA-512").digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-512 no está disponible en esta JVM", e);
        }
    }

    public record TokenClaims(Integer accountId, int tokenVersion) {
    }
}
