package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Invoice;

import java.time.LocalDateTime;

public record InvoiceRequest(
        String productName,
        Integer cant,
        Integer price,
        Integer total,
        LocalDateTime invoiceDate
) {
    public Invoice toEntity() {
        return new Invoice(null, productName, cant, price, total, invoiceDate);
    }
}
