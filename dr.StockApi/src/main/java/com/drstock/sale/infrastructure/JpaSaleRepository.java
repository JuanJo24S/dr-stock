package com.drstock.sale.infrastructure;

import com.drstock.sale.domain.Sale;
import com.drstock.sale.domain.SaleRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/** Adaptador JPA del puerto {@link SaleRepository}. */
@Repository
class JpaSaleRepository implements SaleRepository {

    private final SaleJpaRepository jpa;

    JpaSaleRepository(SaleJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Sale save(Sale sale) {
        return jpa.save(SaleJpaEntity.from(sale)).toDomain();
    }

    @Override
    public Optional<Sale> findById(Long id) {
        return jpa.findWithLinesById(id).map(SaleJpaEntity::toDomain);
    }

    @Override
    public Optional<Sale> findByIdempotencyKey(String idempotencyKey) {
        return jpa.findByIdempotencyKey(idempotencyKey).map(SaleJpaEntity::toDomain);
    }

    @Override
    public List<Sale> findRecent(int limit) {
        List<Long> ids = jpa.findAllByOrderByCreatedAtDescIdDesc(PageRequest.of(0, limit)).stream()
                .map(SaleJpaRepository.SaleIdView::getId)
                .toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        return jpa.findAllByIdInOrderByCreatedAtDescIdDesc(ids).stream().map(SaleJpaEntity::toDomain).toList();
    }
}
