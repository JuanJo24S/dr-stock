package com.example.dr.StockApi.Controller.dto;

public record AccountUpdateRequest(
        String userName,
        String role,
        String password
) {
}
