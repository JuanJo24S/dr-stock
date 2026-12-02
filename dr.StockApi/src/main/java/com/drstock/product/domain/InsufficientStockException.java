package com.drstock.product.domain;

import com.drstock.shared.domain.ConflictException;

import java.util.Map;

/** La venta pide más unidades de las que hay. Lleva los datos para que el cliente señale la línea. */
public class InsufficientStockException extends ConflictException {

    public InsufficientStockException(Integer productId, String productName, int available, int requested) {
        super("INSUFFICIENT_STOCK",
                available == 0
                        ? "«" + productName + "» está agotado"
                        : "Solo quedan " + available + " unidades de «" + productName + "»",
                Map.of("productId", productId, "productName", productName,
                        "available", available, "requested", requested));
    }
}
