package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Service.ProductService;
import lombok.AllArgsConstructor;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@CrossOrigin
@EnableWebSecurity
@AllArgsConstructor
@RequestMapping("/api/products")
@RestController
public class ProductController {

    private ProductService productService;

    @GetMapping
    Iterable<Product> list(){ return productService.findAll()}
}
