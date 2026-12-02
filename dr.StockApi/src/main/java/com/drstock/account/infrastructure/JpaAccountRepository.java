package com.drstock.account.infrastructure;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.AccountRepository;
import com.drstock.account.domain.Role;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Adaptador JPA del puerto {@link AccountRepository}. */
@Repository
class JpaAccountRepository implements AccountRepository {

    private final AccountJpaRepository jpa;

    JpaAccountRepository(AccountJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public List<Account> findAll() {
        return jpa.findAll(Sort.by("username")).stream().map(AccountJpaEntity::toDomain).toList();
    }

    @Override
    public Optional<Account> findById(Integer id) {
        return jpa.findById(id).map(AccountJpaEntity::toDomain);
    }

    @Override
    public Optional<Account> findByUsername(String username) {
        if (username == null || username.isBlank()) {
            return Optional.empty();
        }
        return jpa.findByUsernameIgnoreCase(username.trim()).map(AccountJpaEntity::toDomain);
    }

    @Override
    public boolean existsByUsername(String username) {
        return username != null && jpa.existsByUsernameIgnoreCase(username.trim());
    }

    @Override
    public long countByRole(Role role) {
        return jpa.countByRole(role);
    }

    @Override
    public Account save(Account account) {
        return jpa.save(AccountJpaEntity.from(account)).toDomain();
    }

    @Override
    public void delete(Account account) {
        jpa.deleteById(account.id());
    }
}
