package com.example.dr.StockApi.Health;

import org.springframework.stereotype.Component;

import java.lang.management.ManagementFactory;

/**
 * Cuánto lleva encendido el proceso.
 *
 * Sirve para distinguir un servicio que llevaba rato en marcha de uno que
 * acaba de despertar: en un plan gratuito que se suspende por inactividad, un
 * uptime de segundos significa que fue la propia visita la que lo levantó.
 */
@Component
public class ServiceUptime {

    /** Milisegundos desde que arrancó la JVM. */
    public long millis() {
        return ManagementFactory.getRuntimeMXBean().getUptime();
    }
}
