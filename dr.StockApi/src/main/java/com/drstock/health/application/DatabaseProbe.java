package com.drstock.health.application;

/** Puerto: ¿la base de datos responde? */
public interface DatabaseProbe {

    /**
     * No distingue entre una base caída, una inalcanzable y una que el proveedor eliminó: desde aquí
     * las tres se ven igual.
     */
    boolean isReachable();
}
