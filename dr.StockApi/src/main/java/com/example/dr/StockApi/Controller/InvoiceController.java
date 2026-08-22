package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.InvoiceRequest;
import com.example.dr.StockApi.Controller.dto.InvoiceResponse;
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
    public InvoiceResponse create(@RequestBody InvoiceRequest form){
        Invoice createdInvoice = invoiceService.createInvoice(form.toEntity());
        return InvoiceResponse.from(createdInvoice);
    }

    @GetMapping("/{id}")
    public InvoiceResponse get(@PathVariable Long id){
        return InvoiceResponse.from(invoiceService.findInvoice(id));
    }

}
