package com.example.dr.StockApi.Health;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Duration;

/**
 * Comprueba que la base de datos siga respondiendo.
 *
 * Que el proceso Java esté vivo no significa que la aplicación sirva para
 * algo: sin base, todas las pantallas fallan. Informar "en línea" en ese caso
 * sería peor que no informar nada, porque el usuario confiaría en un servicio
 * que no puede atenderlo.
 */
@Component
public class DatabaseHealth {

    private static final Logger log = LoggerFactory.getLogger(DatabaseHealth.class);

    /** Segundos que se espera por la validación antes de darla por fallida. */
    private static final int VALIDATION_TIMEOUT_SECONDS = 3;

    /**
     * Vigencia del último resultado. Sin esto, el latido del WebSocket y cada
     * consulta al endpoint pagarían por separado la espera completa cuando la
     * base no responde.
     */
    private static final Duration CACHE_TTL = Duration.ofSeconds(10);

    private final DataSource dataSource;

    private volatile boolean lastResult = true;
    private volatile long lastCheckedAt = 0;

    public DatabaseHealth(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    /**
     * No distingue entre una base caída, una inalcanzable y una que el
     * proveedor eliminó: desde aquí las tres se ven igual. Lo único que se
     * puede afirmar es si responde o no.
     */
    public boolean isReachable() {
        long now = System.currentTimeMillis();

        if (now - lastCheckedAt < CACHE_TTL.toMillis()) {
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

    /** Valor que se publica en la API y que el cliente traduce a texto. */
    public String status() {
        return isReachable() ? "connected" : "unavailable";
    }
}
