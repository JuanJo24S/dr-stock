package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.BusinessRequest;
import com.example.dr.StockApi.Controller.dto.BusinessResponse;
import com.example.dr.StockApi.Entity.Business;
import com.example.dr.StockApi.Service.BusinessService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RestController
@RequestMapping("/api/business")
public class BusinessController {

    private final BusinessService businessService;

    @GetMapping
    public BusinessResponse get() {
        return BusinessResponse.from(businessService.getBusiness());
    }

    @PostMapping("/create")
    public ResponseEntity<BusinessResponse> create(@RequestBody BusinessRequest form) {
        Business business = toEntity(form);
        Business created = businessService.createBusiness(business);
        return ResponseEntity.status(HttpStatus.CREATED).body(BusinessResponse.from(created));
    }

    @PutMapping("/update")
    public BusinessResponse update(@RequestBody BusinessRequest form) {
        Business business = toEntity(form);
        Business updated = businessService.updateBusiness(business);
        return BusinessResponse.from(updated);
    }

    private Business toEntity(BusinessRequest form) {
        return new Business(null, form.businessName(), form.address(), form.phone(), form.city(), form.state());
    }
}
