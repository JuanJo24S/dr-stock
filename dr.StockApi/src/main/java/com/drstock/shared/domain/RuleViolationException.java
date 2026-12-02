package com.drstock.shared.domain;

/** Los datos recibidos incumplen una regla del dominio (por ejemplo, la política de contraseñas). */
public class RuleViolationException extends DomainException {

    public RuleViolationException(String code, String message) {
        super(code, message, null);
    }
}
