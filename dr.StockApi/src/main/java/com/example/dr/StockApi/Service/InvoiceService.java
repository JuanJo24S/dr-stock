package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Invoice;
import com.example.dr.StockApi.Repository.InvoiceRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;

    public Invoice createInvoice(Invoice invoice){
        return invoiceRepository.save(invoice);
    }

    public Invoice findInvoice(Long invoiceId){
        return invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new EntityNotFoundException("Factura no encontrada: " + invoiceId));
    }
}
