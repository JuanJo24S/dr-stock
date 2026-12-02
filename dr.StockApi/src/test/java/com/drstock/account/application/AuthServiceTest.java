package com.drstock.account.application;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import com.drstock.shared.domain.AuthenticationFailedException;
import com.drstock.shared.domain.RateLimitExceededException;
import com.drstock.shared.domain.RuleViolationException;
import com.drstock.support.FakePasswordHasher;
import com.drstock.support.InMemoryAccountRepository;
import com.drstock.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AuthServiceTest {

    private static final String IP = "10.0.0.1";

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final InMemoryAccountRepository accounts = new InMemoryAccountRepository();
    private final FakePasswordHasher hasher = new FakePasswordHasher();
    private final TokenIssuer tokens = account -> new TokenIssuer.AccessToken(
            "token-" + account.id() + "-v" + account.tokenVersion(), clock.instant().plusSeconds(60));
    private final AuthService authService =
            new AuthService(accounts, hasher, tokens, new LoginThrottle(clock, 3, Duration.ofMinutes(15)));

    private Account maria;

    @BeforeEach
    void setUp() {
        maria = accounts.save(Account.restore(null, "maria", Role.USER, hasher.hash("correcta123"),
                clock.instant(), 0, false));
    }

    @Test
    void loginIssuesATokenForValidCredentials() {
        Session session = authService.login("MARIA", "correcta123", IP);

        assertThat(session.account().id()).isEqualTo(maria.id());
        assertThat(session.token().value()).isEqualTo("token-" + maria.id() + "-v0");
    }

    @Test
    void wrongPasswordAndUnknownUserFailTheSameWay() {
        assertThatThrownBy(() -> authService.login("maria", "incorrecta", IP))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage(AuthService.INVALID_CREDENTIALS);
        assertThatThrownBy(() -> authService.login("nadie", "incorrecta", IP))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage(AuthService.INVALID_CREDENTIALS);
    }

    @Test
    void repeatedFailuresAreThrottledEvenWithTheRightPassword() {
        for (int i = 0; i < 3; i++) {
            assertThatThrownBy(() -> authService.login("maria", "incorrecta", IP))
                    .isInstanceOf(AuthenticationFailedException.class);
        }

        assertThatThrownBy(() -> authService.login("maria", "correcta123", IP))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void changingOwnPasswordRequiresTheCurrentOneAndRevokesOldTokens() {
        assertThatThrownBy(() -> authService.changeOwnPassword(maria.id(), "incorrecta", "nueva-clave-1"))
                .isInstanceOfSatisfying(RuleViolationException.class,
                        e -> assertThat(e.code()).isEqualTo("WRONG_PASSWORD"));

        Session session = authService.changeOwnPassword(maria.id(), "correcta123", "nueva-clave-1");

        assertThat(session.account().tokenVersion()).isEqualTo(1);
        assertThat(session.token().value()).endsWith("-v1");
        assertThat(authService.login("maria", "nueva-clave-1", IP).account().id()).isEqualTo(maria.id());
    }

    @Test
    void newPasswordMustBeStrongAndDifferent() {
        assertThatThrownBy(() -> authService.changeOwnPassword(maria.id(), "correcta123", "corta"))
                .isInstanceOfSatisfying(RuleViolationException.class,
                        e -> assertThat(e.code()).isEqualTo("WEAK_PASSWORD"));
        assertThatThrownBy(() -> authService.changeOwnPassword(maria.id(), "correcta123", "correcta123"))
                .isInstanceOfSatisfying(RuleViolationException.class,
                        e -> assertThat(e.code()).isEqualTo("SAME_PASSWORD"));
    }
}
