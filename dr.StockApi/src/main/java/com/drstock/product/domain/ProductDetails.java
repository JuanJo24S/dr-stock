package com.drstock.product.domain;

/** Datos editables de un producto. Agrupa los campos para no pasar siete parámetros sueltos. */
public record ProductDetails(
        String name,
        String description,
        int price,
        int stock,
        int minStock,
        String category,
        String provider
) {
}
