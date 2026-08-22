package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Account;

public record SignUpRequest(
        String userName,
        String role,
        String password
) {
    public Account toEntity() {
        Account account = new Account();
        account.setUserName(userName);
        account.setRole(role);
        account.setPassword(password);
        return account;
    }
}
