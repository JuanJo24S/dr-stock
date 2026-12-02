package com.drstock.business.infrastructure;

import com.drstock.business.domain.Business;
import com.drstock.business.domain.BusinessRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/** Adaptador JPA del puerto {@link BusinessRepository}. */
@Repository
class JpaBusinessRepository implements BusinessRepository {

    private final BusinessJpaRepository jpa;

    JpaBusinessRepository(BusinessJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Optional<Business> find() {
        return jpa.findById(BusinessJpaEntity.SINGLETON_ID).map(BusinessJpaEntity::toDomain);
    }

    @Override
    public Business save(Business business) {
        return jpa.save(BusinessJpaEntity.from(business)).toDomain();
    }
}
