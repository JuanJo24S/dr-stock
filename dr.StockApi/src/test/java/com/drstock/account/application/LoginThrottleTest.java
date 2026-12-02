package com.drstock.account.application;

import com.drstock.shared.domain.RateLimitExceededException;
import com.drstock.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginThrottleTest {

    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final LoginThrottle throttle = new LoginThrottle(clock, 3, WINDOW);

    @Test
    void blocksAnAccountAfterTooManyFailuresFromTheSameOrigin() {
        failTimes("maria", "1.1.1.1", 3);

        assertThatThrownBy(() -> throttle.checkAllowed("maria", "1.1.1.1"))
                .isInstanceOfSatisfying(RateLimitExceededException.class, e -> {
                    assertThat(e.code()).isEqualTo("TOO_MANY_ATTEMPTS");
                    assertThat(e.retryAfter()).isEqualTo(WINDOW);
                    assertThat(e.getMessage()).contains("15 minutos");
                });
    }

    @Test
    void usernameMatchingIgnoresCaseAndSpaces() {
        failTimes("Maria", "1.1.1.1", 2);
        throttle.recordFailure(" maria ", "1.1.1.1");

        assertThatThrownBy(() -> throttle.checkAllowed("MARIA", "1.1.1.1"))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void otherOriginsAreNotAffected() {
        failTimes("maria", "1.1.1.1", 3);

        assertThatCode(() -> throttle.checkAllowed("maria", "2.2.2.2")).doesNotThrowAnyException();
    }

    @Test
    void failuresExpireWhenTheWindowPasses() {
        failTimes("maria", "1.1.1.1", 3);

        clock.advance(WINDOW);

        assertThatCode(() -> throttle.checkAllowed("maria", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void successfulLoginClearsTheAccountHistory() {
        failTimes("maria", "1.1.1.1", 2);
        throttle.recordSuccess("maria", "1.1.1.1");
        failTimes("maria", "1.1.1.1", 2);

        assertThatCode(() -> throttle.checkAllowed("maria", "1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void blocksAnOriginThatSweepsManyAccounts() {
        for (int i = 0; i < 12; i++) {
            throttle.recordFailure("cuenta" + i, "3.3.3.3");
        }

        assertThatThrownBy(() -> throttle.checkAllowed("otra-cuenta", "3.3.3.3"))
                .isInstanceOf(RateLimitExceededException.class);
    }

    private void failTimes(String username, String ip, int times) {
        for (int i = 0; i < times; i++) {
            throttle.checkAllowed(username, ip);
            throttle.recordFailure(username, ip);
        }
    }
}
