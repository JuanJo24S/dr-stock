package com.drstock.shared.security;

import com.drstock.account.application.TokenIssuer.AccessToken;
import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import com.drstock.shared.config.AppProperties;
import com.drstock.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtTokenProviderTest {

    private static final String SECRET = "una-clave-de-pruebas-suficientemente-larga-para-hs512"; // secret-scan:allow (dato de prueba)
    private static final Duration EXPIRATION = Duration.ofHours(8);

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final JwtTokenProvider provider = new JwtTokenProvider(properties(SECRET), clock);
    private final Account account = Account.restore(42, "maria", Role.USER, "hash", clock.instant(), 3, false);

    private static AppProperties properties(String secret) {
        return new AppProperties(new AppProperties.Security(
                new AppProperties.Jwt(secret, EXPIRATION),
                new AppProperties.Cors(List.of("http://localhost:4200")),
                new AppProperties.LoginThrottle(5, Duration.ofMinutes(15))));
    }

    @Test
    void issuedTokensCarryTheAccountAndItsVersion() {
        AccessToken token = provider.issue(account);

        assertThat(token.expiresAt()).isEqualTo(clock.instant().plus(EXPIRATION));
        assertThat(provider.parse(token.value()))
                .contains(new JwtTokenProvider.TokenClaims(42, 3));
    }

    @Test
    void expiredTokensAreRejected() {
        AccessToken token = provider.issue(account);

        clock.advance(EXPIRATION.plusSeconds(1));

        assertThat(provider.parse(token.value())).isEmpty();
    }

    @Test
    void tokensSignedWithAnotherKeyOrTamperedAreRejected() {
        JwtTokenProvider other = new JwtTokenProvider(properties(SECRET + "-otra"), clock);
        String foreign = other.issue(account).value();
        String token = provider.issue(account).value();
        String tampered = token.substring(0, token.length() - 4) + "AAAA";

        assertThat(provider.parse(foreign)).isEmpty();
        assertThat(provider.parse(tampered)).isEmpty();
        assertThat(provider.parse("no-es-un-token")).isEmpty();
    }

    @Test
    void refusesTheSecretThatWasPublishedInTheRepository() {
        assertThatThrownBy(() -> new JwtTokenProvider(
                properties("dev-only-secret-key-change-me-before-deploying-to-prod-0123456789"), clock))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void theTokenIsNeverPrintedInLogs() {
        AccessToken token = provider.issue(account);

        assertThat(token.toString()).doesNotContain(token.value()).contains("****");
    }
}
