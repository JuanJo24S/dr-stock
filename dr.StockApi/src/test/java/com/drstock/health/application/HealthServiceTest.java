package com.drstock.health.application;

import com.drstock.support.MutableClock;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class HealthServiceTest {

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");

    @Test
    void reportsTheDatabaseAsConnectedWhenItResponds() {
        HealthService service = new HealthService(() -> true, () -> 1_234L, clock);

        assertThat(service.current())
                .isEqualTo(new HealthStatus("online", "connected", 1_234L, clock.instant()));
    }

    @Test
    void staysOnlineButFlagsTheDatabaseWhenItDoesNotRespond() {
        HealthService service = new HealthService(() -> false, () -> 10L, clock);

        HealthStatus status = service.current();

        assertThat(status.status()).isEqualTo("online");
        assertThat(status.database()).isEqualTo("unavailable");
    }
}
