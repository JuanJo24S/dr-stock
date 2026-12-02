package com.drstock.shared.domain;

/** Credenciales rechazadas. El mensaje es el mismo exista o no el usuario, para no revelar cuáles existen. */
public class AuthenticationFailedException extends DomainException {

    public AuthenticationFailedException(String message) {
        super("INVALID_CREDENTIALS", message, null);
    }
}
