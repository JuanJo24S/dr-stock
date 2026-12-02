package com.drstock.product.infrastructure;

import com.drstock.product.domain.Product;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product")
class ProductJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(nullable = false)
    private int price;

    @Column(name = "stock_amount", nullable = false)
    private int stock;

    @Column(name = "min_stock", nullable = false)
    private int minStock;

    private String category;

    private String provider;

    protected ProductJpaEntity() {
    }

    static ProductJpaEntity from(Product product) {
        ProductJpaEntity entity = new ProductJpaEntity();
        entity.id = product.id();
        entity.name = product.name();
        entity.description = product.description();
        entity.price = product.price();
        entity.stock = product.stock();
        entity.minStock = product.minStock();
        entity.category = product.category();
        entity.provider = product.provider();
        return entity;
    }

    Product toDomain() {
        return Product.restore(id, name, description, price, stock, minStock, category, provider);
    }
}
