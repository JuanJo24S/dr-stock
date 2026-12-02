package com.drstock.sale.infrastructure;

import com.drstock.sale.domain.SaleLine;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "sale_line")
class SaleLineJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sale_id", nullable = false)
    private SaleJpaEntity sale;

    @Column(name = "line_number", nullable = false)
    private int lineNumber;

    @Column(name = "product_id")
    private Integer productId;

    @Column(name = "product_name", nullable = false)
    private String productName;

    @Column(name = "unit_price", nullable = false)
    private int unitPrice;

    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false)
    private long subtotal;

    protected SaleLineJpaEntity() {
    }

    static SaleLineJpaEntity from(SaleJpaEntity sale, int lineNumber, SaleLine line) {
        SaleLineJpaEntity entity = new SaleLineJpaEntity();
        entity.sale = sale;
        entity.lineNumber = lineNumber;
        entity.productId = line.productId();
        entity.productName = line.productName();
        entity.unitPrice = line.unitPrice();
        entity.quantity = line.quantity();
        entity.subtotal = line.subtotal();
        return entity;
    }

    SaleLine toDomain() {
        return new SaleLine(productId, productName, unitPrice, quantity);
    }
}
