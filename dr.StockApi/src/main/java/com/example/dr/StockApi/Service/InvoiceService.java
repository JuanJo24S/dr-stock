package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Invoice;
import com.example.dr.StockApi.Repository.InvoiceRepository;
import org.springframework.stereotype.Service;

@Service
public class InvoiceService {

    private InvoiceRepository invoiceRepository;

    public Invoice createInvoice(Invoice invoice){

        return invoiceRepository.save(invoice);
    }

    public  Invoice findInvoice(Integer invoiceId){
        return invoiceRepository.
                findById(invoiceId).
                orElse(null);
    }
}
