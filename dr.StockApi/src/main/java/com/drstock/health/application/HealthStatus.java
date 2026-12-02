package com.drstock.health.application;

import java.time.Instant;

/**
 * @param status   estado del servicio web; si este objeto existe, el proceso responde
 * @param database {@code connected} o {@code unavailable}. Va aparte porque la API puede responder
 *                 con la base caída, y en ese caso la aplicación no sirve.
 * @param uptimeMs milisegundos desde que arrancó el proceso. Un valor pequeño delata que el servicio
 *                 acaba de salir de la suspensión del plan gratuito.
 */
public record HealthStatus(String status, String database, long uptimeMs, Instant timestamp) {
}
