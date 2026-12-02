package com.drstock.sale.domain;

import com.drstock.shared.domain.RuleViolationException;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Venta registrada. El total siempre se calcula de las líneas: nunca se acepta uno enviado por el cliente. */
public final class Sale {

    private final Long id;
    private final Instant createdAt;
    private final Integer sellerId;
    private final String sellerUsername;
    private final Customer customer;
    private final List<SaleLine> lines;
    private final String idempotencyKey;

    private Sale(Long id, Instant createdAt, Integer sellerId, String sellerUsername, Customer customer,
                 List<SaleLine> lines, String idempotencyKey) {
        this.id = id;
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.sellerId = sellerId;
        this.sellerUsername = Objects.requireNonNull(sellerUsername, "sellerUsername");
        this.customer = customer == null || customer.isEmpty() ? null : customer;
        this.lines = List.copyOf(lines);
        this.idempotencyKey = idempotencyKey;
    }

    public static Sale register(Instant now, Integer sellerId, String sellerUsername, Customer customer,
                                List<SaleLine> lines, String idempotencyKey) {
        if (lines == null || lines.isEmpty()) {
            throw new RuleViolationException("EMPTY_SALE", "La venta debe tener al menos un producto");
        }
        return new Sale(null, now, sellerId, sellerUsername, customer, lines, idempotencyKey);
    }

    public static Sale restore(Long id, Instant createdAt, Integer sellerId, String sellerUsername, Customer customer,
                               List<SaleLine> lines, String idempotencyKey) {
        return new Sale(id, createdAt, sellerId, sellerUsername, customer, lines, idempotencyKey);
    }

    public long total() {
        return lines.stream().mapToLong(SaleLine::subtotal).sum();
    }

    public Long id() {
        return id;
    }

    public Instant createdAt() {
        return createdAt;
    }

    public Integer sellerId() {
        return sellerId;
    }

    public String sellerUsername() {
        return sellerUsername;
    }

    /** {@code null} cuando es una venta a consumidor final. */
    public Customer customer() {
        return customer;
    }

    public List<SaleLine> lines() {
        return lines;
    }

    public String idempotencyKey() {
        return idempotencyKey;
    }
}
