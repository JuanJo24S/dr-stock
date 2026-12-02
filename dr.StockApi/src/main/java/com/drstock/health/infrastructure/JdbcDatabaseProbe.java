package com.drstock.health.infrastructure;

import com.drstock.health.application.DatabaseProbe;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Comprueba la base pidiendo una conexión y validándola. Guarda el resultado unos segundos: sin eso,
 * el latido del WebSocket y cada consulta al endpoint pagarían por separado la espera completa
 * cuando la base no responde.
 */
class JdbcDatabaseProbe implements DatabaseProbe {

    private static final Logger log = LoggerFactory.getLogger(JdbcDatabaseProbe.class);

    static final int VALIDATION_TIMEOUT_SECONDS = 3;
    static final Duration CACHE_TTL = Duration.ofSeconds(10);

    private final DataSource dataSource;
    private final Clock clock;

    private volatile boolean lastResult = true;
    private volatile Instant lastCheckedAt;

    JdbcDatabaseProbe(DataSource dataSource, Clock clock) {
        this.dataSource = dataSource;
        this.clock = clock;
    }

    @Override
    public boolean isReachable() {
        Instant now = clock.instant();
        Instant checkedAt = lastCheckedAt;
        if (checkedAt != null && now.isBefore(checkedAt.plus(CACHE_TTL))) {
            return lastResult;
        }
        lastResult = probe();
        lastCheckedAt = now;
        return lastResult;
    }

    private boolean probe() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.isValid(VALIDATION_TIMEOUT_SECONDS);
        } catch (SQLException e) {
            log.warn("La base de datos no responde: {}", e.getMessage());
            return false;
        }
    }
}
