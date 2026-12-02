package com.drstock.account.domain;

import java.util.List;
import java.util.Optional;

/** Puerto de persistencia de cuentas. El dominio no sabe si detrás hay JPA, JDBC o memoria. */
public interface AccountRepository {

    List<Account> findAll();

    Optional<Account> findById(Integer id);

    /** La búsqueda ignora mayúsculas: «Admin» y «admin» son la misma cuenta. */
    Optional<Account> findByUsername(String username);

    boolean existsByUsername(String username);

    long countByRole(Role role);

    Account save(Account account);

    void delete(Account account);
}
