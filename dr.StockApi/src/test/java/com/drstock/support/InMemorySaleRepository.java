package com.drstock.support;

import com.drstock.sale.domain.Sale;
import com.drstock.sale.domain.SaleRepository;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

public final class InMemorySaleRepository implements SaleRepository {

    private final Map<Long, Sale> rows = new LinkedHashMap<>();
    private long nextId = 1;

    @Override
    public Sale save(Sale sale) {
        Long id = sale.id() != null ? sale.id() : nextId++;
        Sale stored = Sale.restore(id, sale.createdAt(), sale.sellerId(), sale.sellerUsername(), sale.customer(),
                sale.lines(), sale.idempotencyKey());
        rows.put(id, stored);
        return stored;
    }

    @Override
    public Optional<Sale> findById(Long id) {
        return Optional.ofNullable(rows.get(id));
    }

    @Override
    public Optional<Sale> findByIdempotencyKey(String idempotencyKey) {
        return rows.values().stream().filter(sale -> Objects.equals(sale.idempotencyKey(), idempotencyKey)).findFirst();
    }

    @Override
    public List<Sale> findRecent(int limit) {
        return rows.values().stream()
                .sorted(Comparator.comparing(Sale::createdAt).reversed())
                .limit(limit)
                .toList();
    }

    public int count() {
        return rows.size();
    }
}
