package com.drstock.sale.domain;

import com.drstock.shared.domain.Text;

/**
 * Datos opcionales del cliente para el recibo. Solo se guarda lo que el vendedor escribió: una
 * venta de mostrador no necesita identificar a nadie («Consumidor final»).
 */
public record Customer(String name, String phone, String email, String city) {

    public Customer {
        name = Text.trimToNull(name);
        phone = Text.trimToNull(phone);
        email = Text.trimToNull(email);
        city = Text.trimToNull(city);
    }

    public boolean isEmpty() {
        return name == null && phone == null && email == null && city == null;
    }
}
