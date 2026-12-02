package com.drstock.sale.infrastructure;

import com.drstock.sale.domain.Customer;
import com.drstock.sale.domain.Sale;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sale")
class SaleJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "seller_id")
    private Integer sellerId;

    @Column(name = "seller_username", nullable = false)
    private String sellerUsername;

    @Column(name = "customer_name")
    private String customerName;

    @Column(name = "customer_phone")
    private String customerPhone;

    @Column(name = "customer_email")
    private String customerEmail;

    @Column(name = "customer_city")
    private String customerCity;

    @Column(nullable = false)
    private long total;

    @Column(name = "idempotency_key")
    private String idempotencyKey;

    @OneToMany(mappedBy = "sale", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("lineNumber")
    private List<SaleLineJpaEntity> lines = new ArrayList<>();

    protected SaleJpaEntity() {
    }

    static SaleJpaEntity from(Sale sale) {
        SaleJpaEntity entity = new SaleJpaEntity();
        entity.id = sale.id();
        entity.createdAt = sale.createdAt();
        entity.sellerId = sale.sellerId();
        entity.sellerUsername = sale.sellerUsername();
        Customer customer = sale.customer();
        if (customer != null) {
            entity.customerName = customer.name();
            entity.customerPhone = customer.phone();
            entity.customerEmail = customer.email();
            entity.customerCity = customer.city();
        }
        entity.total = sale.total();
        entity.idempotencyKey = sale.idempotencyKey();
        for (int index = 0; index < sale.lines().size(); index++) {
            entity.lines.add(SaleLineJpaEntity.from(entity, index + 1, sale.lines().get(index)));
        }
        return entity;
    }

    Sale toDomain() {
        Customer customer = new Customer(customerName, customerPhone, customerEmail, customerCity);
        return Sale.restore(id, createdAt, sellerId, sellerUsername, customer,
                lines.stream().map(SaleLineJpaEntity::toDomain).toList(), idempotencyKey);
    }
}
