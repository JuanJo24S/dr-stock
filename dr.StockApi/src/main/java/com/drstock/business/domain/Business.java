package com.drstock.business.domain;

import com.drstock.shared.domain.Text;

/** Datos del negocio que encabezan cada recibo. Hay uno solo por instalación. */
public record Business(String name, String address, String phone, String city, String state) {

    public Business {
        name = Text.require(name, "INVALID_BUSINESS", "El nombre del negocio es obligatorio");
        address = Text.require(address, "INVALID_BUSINESS", "La dirección es obligatoria");
        phone = Text.require(phone, "INVALID_BUSINESS", "El teléfono es obligatorio");
        city = Text.require(city, "INVALID_BUSINESS", "La ciudad es obligatoria");
        state = Text.require(state, "INVALID_BUSINESS", "El departamento es obligatorio");
    }
}
