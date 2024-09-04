package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Service.ProductService;
import lombok.AllArgsConstructor;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@EnableWebSecurity
@AllArgsConstructor
@RequestMapping("/api/products/formulas")
@RestController
public class ProductPriceControler {

    private ProductService productService;

    @GetMapping
    public Iterable<Product>list(){
        return productService.findAll();
    }

    @GetMapping({"id"})
    public Product suggestedPrice(@PathVariable Integer id,
                                  Product form){
        return productService.updateProduct(id, form);

    }

}
