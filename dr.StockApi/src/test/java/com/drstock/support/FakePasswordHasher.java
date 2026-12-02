package com.drstock.support;

import com.drstock.account.application.PasswordHasher;

/** Hash trivial y reversible: suficiente para probar la lógica sin el costo de BCrypt. */
public final class FakePasswordHasher implements PasswordHasher {

    private static final String PREFIX = "hashed:";

    @Override
    public String hash(String rawPassword) {
        return PREFIX + rawPassword;
    }

    @Override
    public boolean matches(String rawPassword, String passwordHash) {
        return (PREFIX + rawPassword).equals(passwordHash);
    }
}
