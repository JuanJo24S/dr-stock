package com.example.dr.StockApi.Controller.dto;

import java.time.Instant;

/**
 * @param status   estado del servicio web
 * @param database `connected` o `unavailable`. Se informa aparte porque la API
 *                 puede responder perfectamente con la base caída, y en ese
 *                 caso la aplicación no sirve.
 * @param uptimeMs milisegundos desde que arrancó el proceso. Un valor pequeño
 *                 delata que el servicio acaba de salir de la suspensión.
 */
public record HealthResponse(
        String status,
        String database,
        long uptimeMs,
        Instant timestamp
) {
}
