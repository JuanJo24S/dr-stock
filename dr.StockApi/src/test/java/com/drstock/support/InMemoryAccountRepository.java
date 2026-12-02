package com.drstock.support;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.AccountRepository;
import com.drstock.account.domain.Role;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/** Repositorio en memoria: copia las cuentas al guardar y al leer, como lo haría la base. */
public final class InMemoryAccountRepository implements AccountRepository {

    private final Map<Integer, Account> rows = new LinkedHashMap<>();
    private int nextId = 1;

    @Override
    public List<Account> findAll() {
        return new ArrayList<>(rows.values().stream().map(InMemoryAccountRepository::copy).toList());
    }

    @Override
    public Optional<Account> findById(Integer id) {
        return Optional.ofNullable(rows.get(id)).map(InMemoryAccountRepository::copy);
    }

    @Override
    public Optional<Account> findByUsername(String username) {
        String wanted = username.trim().toLowerCase(Locale.ROOT);
        return rows.values().stream()
                .filter(account -> account.username().toLowerCase(Locale.ROOT).equals(wanted))
                .findFirst()
                .map(InMemoryAccountRepository::copy);
    }

    @Override
    public boolean existsByUsername(String username) {
        return findByUsername(username).isPresent();
    }

    @Override
    public long countByRole(Role role) {
        return rows.values().stream().filter(account -> account.role() == role).count();
    }

    @Override
    public Account save(Account account) {
        Integer id = account.id() != null ? account.id() : nextId++;
        Account stored = Account.restore(id, account.username(), account.role(), account.passwordHash(),
                account.createdAt(), account.tokenVersion(), account.mustChangePassword());
        rows.put(id, stored);
        return copy(stored);
    }

    @Override
    public void delete(Account account) {
        rows.remove(account.id());
    }

    private static Account copy(Account account) {
        return Account.restore(account.id(), account.username(), account.role(), account.passwordHash(),
                account.createdAt(), account.tokenVersion(), account.mustChangePassword());
    }
}
