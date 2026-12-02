package com.drstock.business.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

interface BusinessJpaRepository extends JpaRepository<BusinessJpaEntity, Integer> {
}
