package com.drstock.shared.domain;

import java.util.Map;

/**
 * Error de negocio. El mensaje está en español y es seguro de mostrar al usuario:
 * nunca lleva datos internos. El código permite al cliente reaccionar sin parsear texto.
 */
public abstract class DomainException extends RuntimeException {

    private final String code;
    private final Map<String, Object> details;

    protected DomainException(String code, String message, Map<String, Object> details) {
        super(message);
        this.code = code;
        this.details = details == null ? Map.of() : Map.copyOf(details);
    }

    public String code() {
        return code;
    }

    public Map<String, Object> details() {
        return details;
    }
}
