package com.example.dr.StockApi.Controller.dto;

public record ProductBatchItem(
        Integer id,
        String name,
        String description,
        Integer price,
        Integer stockAmount,
        String category,
        String provider
) {
}
