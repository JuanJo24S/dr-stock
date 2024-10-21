package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Invoice;
import org.springframework.data.repository.CrudRepository;

public interface InvoiceRepository extends CrudRepository<Invoice, Integer> {
}
