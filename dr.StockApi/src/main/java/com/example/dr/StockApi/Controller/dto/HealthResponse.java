package com.example.dr.StockApi.Controller.dto;

import java.time.Instant;

/**
 * @param status   estado del servicio web
 * @param database `connected` o `unavailable`. Se informa aparte porque la API
 *                 puede responder perfectamente con la base caída, y en ese
 *                 caso la aplicación no sirve.
 */
public record HealthResponse(
        String status,
        String database,
        Instant timestamp
) {
}
