package com.drstock.shared.domain;

public class NotFoundException extends DomainException {

    public NotFoundException(String message) {
        super("NOT_FOUND", message, null);
    }
}
