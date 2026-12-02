package com.drstock.account.domain;

import com.drstock.shared.domain.RuleViolationException;
import com.drstock.shared.domain.Text;

import java.time.Instant;
import java.util.Objects;

/**
 * Cuenta de acceso al sistema.
 *
 * <p>{@code tokenVersion} se incrementa cada vez que cambian las credenciales: los tokens emitidos
 * con una versión anterior dejan de valer, así un cambio de contraseña cierra las demás sesiones.
 */
public class Account {

    private final Integer id;
    private String username;
    private Role role;
    private String passwordHash;
    private final Instant createdAt;
    private int tokenVersion;
    private boolean mustChangePassword;

    private Account(Integer id, String username, Role role, String passwordHash, Instant createdAt,
                    int tokenVersion, boolean mustChangePassword) {
        this.id = id;
        this.username = Objects.requireNonNull(username, "username");
        this.role = Objects.requireNonNull(role, "role");
        this.passwordHash = Objects.requireNonNull(passwordHash, "passwordHash");
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.tokenVersion = tokenVersion;
        this.mustChangePassword = mustChangePassword;
    }

    /**
     * Cuenta nueva creada por un administrador. La contraseña la eligió otra persona, así que
     * el titular debe cambiarla en su primer ingreso.
     */
    public static Account create(String username, Role role, String passwordHash, Instant now) {
        return new Account(null, Username.normalize(username), role, passwordHash, now, 0, true);
    }

    /** Reconstruye una cuenta ya guardada. No revalida: los datos ya pasaron por las reglas al crearse. */
    public static Account restore(Integer id, String username, Role role, String passwordHash, Instant createdAt,
                                  int tokenVersion, boolean mustChangePassword) {
        return new Account(id, username, role, passwordHash, createdAt, tokenVersion, mustChangePassword);
    }

    public void rename(String newUsername) {
        this.username = Username.normalize(newUsername);
    }

    public void changeRole(Role newRole) {
        this.role = Objects.requireNonNull(newRole, "role");
    }

    /** El titular eligió su propia contraseña: ya no hace falta pedirle que la cambie. */
    public void changeOwnPassword(String newPasswordHash) {
        replacePassword(newPasswordHash);
        this.mustChangePassword = false;
    }

    /** Un administrador fijó una contraseña temporal: el titular deberá cambiarla al ingresar. */
    public void resetPassword(String temporaryPasswordHash) {
        replacePassword(temporaryPasswordHash);
        this.mustChangePassword = true;
    }

    private void replacePassword(String newPasswordHash) {
        this.passwordHash = Objects.requireNonNull(newPasswordHash, "passwordHash");
        this.tokenVersion++;
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public Integer id() {
        return id;
    }

    public String username() {
        return username;
    }

    public Role role() {
        return role;
    }

    public String passwordHash() {
        return passwordHash;
    }

    public Instant createdAt() {
        return createdAt;
    }

    public int tokenVersion() {
        return tokenVersion;
    }

    public boolean mustChangePassword() {
        return mustChangePassword;
    }

    /** Reglas del nombre de usuario. */
    static final class Username {

        static final int MIN_LENGTH = 3;
        static final int MAX_LENGTH = 50;

        private Username() {
        }

        static String normalize(String raw) {
            String value = Text.require(raw, "INVALID_USERNAME", "El nombre de usuario es obligatorio");
            boolean validLength = value.length() >= MIN_LENGTH && value.length() <= MAX_LENGTH;
            if (!validLength || value.chars().anyMatch(Character::isWhitespace)) {
                throw new RuleViolationException("INVALID_USERNAME",
                        "El nombre de usuario debe tener entre " + MIN_LENGTH + " y " + MAX_LENGTH
                                + " caracteres, sin espacios");
            }
            return value;
        }
    }
}
