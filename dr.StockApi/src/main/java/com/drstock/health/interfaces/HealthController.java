package com.drstock.health.interfaces;

import com.drstock.health.application.HealthService;
import com.drstock.health.application.HealthStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Estado del servicio. Es público a propósito: el cliente lo consulta antes de autenticarse, tanto
 * para saber si la API responde como para despertarla (el plan gratuito la suspende por inactividad).
 */
@RestController
@RequestMapping("/api/health")
class HealthController {

    private final HealthService healthService;

    HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping
    HealthStatus health() {
        return healthService.current();
    }
}
