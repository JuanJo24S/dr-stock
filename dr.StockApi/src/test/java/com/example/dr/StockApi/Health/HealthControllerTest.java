package com.example.dr.StockApi.Health;

import com.example.dr.StockApi.Controller.HealthController;
import com.example.dr.StockApi.Controller.dto.HealthResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HealthControllerTest {

    @Mock
    private DatabaseHealth databaseHealth;

    @Mock
    private ServiceUptime serviceUptime;

    @Test
    void reportsOnlineWithCurrentTimestamp() {
        when(databaseHealth.status()).thenReturn("connected");
        when(serviceUptime.millis()).thenReturn(90_000L);
        Instant before = Instant.now();

        HealthResponse response = new HealthController(databaseHealth, serviceUptime).health();

        assertEquals("online", response.status());
        assertEquals("connected", response.database());
        assertEquals(90_000L, response.uptimeMs());
        assertFalse(response.timestamp().isBefore(before));
    }

    /**
     * El uptime es lo que delata que el servicio pasa dormido: un valor de
     * segundos significa que fue la propia visita la que lo levantó.
     */
    @Test
    void reportsHowLongTheServiceHasBeenRunning() {
        when(databaseHealth.status()).thenReturn("connected");
        when(serviceUptime.millis()).thenReturn(3_600_000L);

        assertEquals(3_600_000L, new HealthController(databaseHealth, serviceUptime).health().uptimeMs());
    }

    /**
     * El caso que justifica todo esto: el proceso responde, pero sin base la
     * aplicación no sirve. Informar "online" a secas sería engañoso.
     */
    @Test
    void reportsTheDatabaseAsUnavailableWithoutFailing() {
        when(databaseHealth.status()).thenReturn("unavailable");
        when(serviceUptime.millis()).thenReturn(1_000L);

        HealthResponse response = new HealthController(databaseHealth, serviceUptime).health();

        assertEquals("online", response.status());
        assertEquals("unavailable", response.database());
    }
}
