package com.drstock.account.domain;

import com.drstock.shared.domain.RuleViolationException;

/** Requisitos de una contraseña nueva. El cliente los repite para avisar antes de enviar. */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 8;

    /** BCrypt ignora lo que pase de 72 bytes: más largo daría una falsa sensación de seguridad. */
    public static final int MAX_LENGTH = 72;

    private PasswordPolicy() {
    }

    public static void validate(String password) {
        if (password == null || password.isBlank() || password.strip().length() < MIN_LENGTH) {
            throw new RuleViolationException("WEAK_PASSWORD",
                    "La contraseña debe tener al menos " + MIN_LENGTH + " caracteres");
        }
        if (password.length() > MAX_LENGTH) {
            throw new RuleViolationException("WEAK_PASSWORD",
                    "La contraseña no puede tener más de " + MAX_LENGTH + " caracteres");
        }
    }
}
