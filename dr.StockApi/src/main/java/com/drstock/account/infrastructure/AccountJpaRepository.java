package com.drstock.account.infrastructure;

import com.drstock.account.domain.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

interface AccountJpaRepository extends JpaRepository<AccountJpaEntity, Integer> {

    Optional<AccountJpaEntity> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    long countByRole(Role role);
}
