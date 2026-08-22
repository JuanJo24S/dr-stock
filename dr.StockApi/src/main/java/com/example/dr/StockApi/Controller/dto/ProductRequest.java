package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Product;

public record ProductRequest(
        String name,
        String description,
        Integer price,
        Integer stockAmount,
        String category,
        String provider
) {
    public Product toEntity() {
        return new Product(name, description, price, stockAmount, category, provider);
    }
}
