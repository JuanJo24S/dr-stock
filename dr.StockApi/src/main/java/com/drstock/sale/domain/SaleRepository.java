package com.drstock.sale.domain;

import java.util.List;
import java.util.Optional;

/** Puerto de persistencia de ventas. */
public interface SaleRepository {

    Sale save(Sale sale);

    Optional<Sale> findById(Long id);

    Optional<Sale> findByIdempotencyKey(String idempotencyKey);

    /** Las más recientes primero. */
    List<Sale> findRecent(int limit);
}
