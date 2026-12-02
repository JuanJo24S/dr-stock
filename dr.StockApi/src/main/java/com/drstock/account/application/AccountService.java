package com.drstock.account.application;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.AccountRepository;
import com.drstock.account.domain.PasswordPolicy;
import com.drstock.account.domain.Role;
import com.drstock.shared.domain.ConflictException;
import com.drstock.shared.domain.NotFoundException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.Objects;

/** Administración de cuentas. Solo la usan administradores; la regla la aplica la capa de seguridad. */
public class AccountService {

    private final AccountRepository accounts;
    private final PasswordHasher passwordHasher;
    private final Clock clock;

    public AccountService(AccountRepository accounts, PasswordHasher passwordHasher, Clock clock) {
        this.accounts = accounts;
        this.passwordHasher = passwordHasher;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Account> list() {
        return accounts.findAll();
    }

    @Transactional
    public Account create(String username, Role role, String password) {
        PasswordPolicy.validate(password);
        Account account = Account.create(username, role, passwordHasher.hash(password), clock.instant());
        ensureUsernameAvailable(account.username(), null);
        return accounts.save(account);
    }

    @Transactional
    public Account update(Integer id, String username, Role role) {
        Account account = find(id);
        if (account.isAdmin() && role != Role.ADMIN) {
            ensureAnotherAdminExists("No puedes quitarle el rol de administrador a la última cuenta administradora");
        }
        account.rename(username);
        ensureUsernameAvailable(account.username(), account.id());
        account.changeRole(role);
        return accounts.save(account);
    }

    /** Fija una contraseña temporal; el titular la cambiará al ingresar y sus sesiones abiertas se cierran. */
    @Transactional
    public void resetPassword(Integer id, String temporaryPassword) {
        PasswordPolicy.validate(temporaryPassword);
        Account account = find(id);
        account.resetPassword(passwordHasher.hash(temporaryPassword));
        accounts.save(account);
    }

    @Transactional
    public void delete(Integer id, Integer actingAccountId) {
        if (Objects.equals(id, actingAccountId)) {
            throw new ConflictException("SELF_DELETE", "No puedes eliminar tu propia cuenta");
        }
        Account account = find(id);
        if (account.isAdmin()) {
            ensureAnotherAdminExists("No puedes eliminar la última cuenta administradora");
        }
        accounts.delete(account);
    }

    private Account find(Integer id) {
        return accounts.findById(id).orElseThrow(() -> new NotFoundException("La cuenta no existe"));
    }

    private void ensureUsernameAvailable(String username, Integer ownerId) {
        accounts.findByUsername(username)
                .filter(existing -> !Objects.equals(existing.id(), ownerId))
                .ifPresent(existing -> {
                    throw new ConflictException("USERNAME_TAKEN", "Ya existe una cuenta con ese nombre de usuario");
                });
    }

    private void ensureAnotherAdminExists(String message) {
        if (accounts.countByRole(Role.ADMIN) <= 1) {
            throw new ConflictException("LAST_ADMIN", message);
        }
    }
}
