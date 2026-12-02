package com.drstock.product.infrastructure;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

interface ProductJpaRepository extends JpaRepository<ProductJpaEntity, Integer> {

    /** Se ordena por id para que dos ventas bloqueen siempre en el mismo orden y no se crucen. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ProductJpaEntity p where p.id in :ids order by p.id")
    List<ProductJpaEntity> findAllByIdForUpdate(@Param("ids") Collection<Integer> ids);
}
