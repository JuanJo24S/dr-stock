package com.drstock.shared.domain;

import java.util.Map;

/** La operación es válida en sí misma pero choca con el estado actual de los datos. */
public class ConflictException extends DomainException {

    public ConflictException(String code, String message) {
        this(code, message, null);
    }

    public ConflictException(String code, String message, Map<String, Object> details) {
        super(code, message, details);
    }
}
