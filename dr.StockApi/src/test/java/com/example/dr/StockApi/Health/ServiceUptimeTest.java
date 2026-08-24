package com.example.dr.StockApi.Health;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ServiceUptimeTest {

    @Test
    void reportsAPositiveUptime() {
        assertTrue(new ServiceUptime().millis() > 0);
    }

    @Test
    void neverGoesBackwards() throws InterruptedException {
        ServiceUptime uptime = new ServiceUptime();
        long first = uptime.millis();
        Thread.sleep(15);

        assertTrue(uptime.millis() >= first);
    }
}
