package com.drstock.account.infrastructure;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "account")
class AccountJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "user_name", nullable = false)
    private String username;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "password", nullable = false)
    private String passwordHash;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "token_version", nullable = false)
    private int tokenVersion;

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword;

    protected AccountJpaEntity() {
    }

    static AccountJpaEntity from(Account account) {
        AccountJpaEntity entity = new AccountJpaEntity();
        entity.id = account.id();
        entity.username = account.username();
        entity.role = account.role();
        entity.passwordHash = account.passwordHash();
        entity.createdAt = account.createdAt();
        entity.tokenVersion = account.tokenVersion();
        entity.mustChangePassword = account.mustChangePassword();
        return entity;
    }

    Account toDomain() {
        return Account.restore(id, username, role, passwordHash, createdAt, tokenVersion, mustChangePassword);
    }
}
