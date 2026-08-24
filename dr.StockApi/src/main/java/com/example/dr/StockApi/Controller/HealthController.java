package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.HealthResponse;
import com.example.dr.StockApi.Health.DatabaseHealth;
import com.example.dr.StockApi.Health.ServiceUptime;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * Estado del servicio. Es público a propósito: el cliente lo consulta antes de
 * autenticarse, tanto para saber si la API responde como para despertarla —el
 * plan gratuito la suspende por inactividad y tarda en volver.
 */
@CrossOrigin
@RequestMapping("/api/health")
@RestController
public class HealthController {

    private final DatabaseHealth databaseHealth;
    private final ServiceUptime serviceUptime;

    public HealthController(DatabaseHealth databaseHealth, ServiceUptime serviceUptime) {
        this.databaseHealth = databaseHealth;
        this.serviceUptime = serviceUptime;
    }

    @GetMapping
    public HealthResponse health() {
        return new HealthResponse(
                "online", databaseHealth.status(), serviceUptime.millis(), Instant.now());
    }
}
