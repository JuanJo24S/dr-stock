package com.drstock.account.application;

/** Puerto para guardar y verificar contraseñas sin conocer el algoritmo concreto. */
public interface PasswordHasher {

    String hash(String rawPassword);

    boolean matches(String rawPassword, String passwordHash);
}
