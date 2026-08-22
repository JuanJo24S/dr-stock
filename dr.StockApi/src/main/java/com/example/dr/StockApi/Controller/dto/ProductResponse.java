package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Product;

public record ProductResponse(
        Integer id,
        String name,
        String description,
        Integer price,
        Integer stockAmount,
        String category,
        String provider
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getStockAmount(),
                product.getCategory(),
                product.getProvider()
        );
    }
}
