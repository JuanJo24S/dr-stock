package com.example.dr.StockApi.Health;

import com.example.dr.StockApi.Controller.HealthController;
import com.example.dr.StockApi.Controller.dto.HealthResponse;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class HealthControllerTest {

    @Test
    void reportsOnlineWithCurrentTimestamp() {
        Instant before = Instant.now();

        HealthResponse response = new HealthController().health();

        assertEquals("online", response.status());
        assertFalse(response.timestamp().isBefore(before));
    }
}
