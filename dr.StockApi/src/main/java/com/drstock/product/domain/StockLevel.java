package com.drstock.product.domain;

/** Estado del stock frente al mínimo que definió el negocio para ese producto. */
public enum StockLevel {
    OUT,
    LOW,
    OK;

    public static StockLevel of(int stock, int minStock) {
        if (stock <= 0) {
            return OUT;
        }
        return stock <= minStock ? LOW : OK;
    }
}
