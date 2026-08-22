package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Invoice;
import com.example.dr.StockApi.Service.InvoiceService;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/invoice")
@RestController 
public class InvoiceController {

    private InvoiceService invoiceService;



    @PostMapping("/create")
    public Invoice create(@RequestBody Invoice invoice){
        return invoiceService.createInvoice(invoice);
    }

    @GetMapping("/{id}")
    public Invoice get(@PathVariable Integer id){
        return invoiceService.findInvoice(id);
    }

}
