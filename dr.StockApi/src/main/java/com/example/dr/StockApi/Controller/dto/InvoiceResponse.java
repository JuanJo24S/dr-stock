package com.example.dr.StockApi.Controller.dto;

import com.example.dr.StockApi.Entity.Invoice;

import java.time.LocalDateTime;

public record InvoiceResponse(
        Long id,
        String productName,
        Integer cant,
        Integer price,
        Integer total,
        LocalDateTime invoiceDate
) {
    public static InvoiceResponse from(Invoice invoice) {
        return new InvoiceResponse(
                invoice.getId(),
                invoice.getProductName(),
                invoice.getCant(),
                invoice.getPrice(),
                invoice.getTotal(),
                invoice.getInvoiceDate()
        );
    }
}
