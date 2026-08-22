package com.example.dr.StockApi.Controller.dto;

public record LoginResponse(
        String token,
        Integer id,
        String userName,
        String role
) {
}
