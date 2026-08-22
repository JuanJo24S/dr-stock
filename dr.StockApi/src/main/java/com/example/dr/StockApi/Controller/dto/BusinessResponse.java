package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Business;

public record BusinessResponse(
        String businessName,
        String address,
        String phone,
        String city,
        String state
) {
    public static BusinessResponse from(Business business) {
        return new BusinessResponse(
                business.getBusinessName(),
                business.getAddress(),
                business.getPhone(),
                business.getCity(),
                business.getState()
        );
    }
}
