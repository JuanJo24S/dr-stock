package com.example.dr.StockApi.Controller.dto;

public record BusinessRequest(
        String businessName,
        String address,
        String phone,
        String city,
        String state
) {
}
