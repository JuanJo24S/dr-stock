package com.drstock.sale.domain;

import com.drstock.shared.domain.RuleViolationException;

import java.util.Objects;

/**
 * Línea de una venta. Guarda nombre y precio tal como estaban al vender: si después el producto
 * cambia de precio o se elimina, el recibo sigue diciendo lo que se cobró.
 */
public record SaleLine(Integer productId, String productName, int unitPrice, int quantity) {

    public SaleLine {
        Objects.requireNonNull(productName, "productName");
        if (unitPrice < 0) {
            throw new RuleViolationException("INVALID_SALE", "El precio no puede ser negativo");
        }
        if (quantity <= 0) {
            throw new RuleViolationException("INVALID_SALE", "La cantidad debe ser mayor que cero");
        }
    }

    public long subtotal() {
        return (long) unitPrice * quantity;
    }
}
