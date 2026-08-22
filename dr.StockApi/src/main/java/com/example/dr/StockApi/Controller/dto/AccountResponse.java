package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Account;

import java.time.LocalDateTime;

public record AccountResponse(
        Integer id,
        String userName,
        String role,
        LocalDateTime createdAt
) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getUserName(),
                account.getRole(),
                account.getCreatedAt()
        );
    }
}
