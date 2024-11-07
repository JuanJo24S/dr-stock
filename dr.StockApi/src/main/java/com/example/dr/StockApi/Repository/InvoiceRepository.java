package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvoiceRepository extends JpaRepository<Invoice, Integer> {
}
