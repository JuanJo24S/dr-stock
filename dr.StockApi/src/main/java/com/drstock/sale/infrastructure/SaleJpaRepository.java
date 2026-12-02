package com.drstock.sale.infrastructure;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

interface SaleJpaRepository extends JpaRepository<SaleJpaEntity, Long> {

    @EntityGraph(attributePaths = "lines")
    Optional<SaleJpaEntity> findWithLinesById(Long id);

    @EntityGraph(attributePaths = "lines")
    Optional<SaleJpaEntity> findByIdempotencyKey(String idempotencyKey);

    /** Primero las ids; las líneas se cargan aparte para no paginar sobre un join. */
    List<SaleIdView> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);

    @EntityGraph(attributePaths = "lines")
    List<SaleJpaEntity> findAllByIdInOrderByCreatedAtDescIdDesc(List<Long> ids);

    interface SaleIdView {
        Long getId();
    }
}
