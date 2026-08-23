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

    @Test
    void reportsOnlineWithCurrentTimestamp() {
        when(databaseHealth.status()).thenReturn("connected");
        Instant before = Instant.now();

        HealthResponse response = new HealthController(databaseHealth).health();

        assertEquals("online", response.status());
        assertEquals("connected", response.database());
        assertFalse(response.timestamp().isBefore(before));
    }

    /**
     * El caso que justifica todo esto: el proceso responde, pero sin base la
     * aplicación no sirve. Informar "online" a secas sería engañoso.
     */
    @Test
    void reportsTheDatabaseAsUnavailableWithoutFailing() {
        when(databaseHealth.status()).thenReturn("unavailable");

        HealthResponse response = new HealthController(databaseHealth).health();

        assertEquals("online", response.status());
        assertEquals("unavailable", response.database());
    }
}
