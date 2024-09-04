package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Service.ProductService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@EnableWebSecurity
@AllArgsConstructor
@RequestMapping("/api/products")
@RestController
public class ProductController {

    private ProductService productService;

    @GetMapping
    public Iterable<Product>list(){
        return productService.findAll();

    }

    @GetMapping({"id"})
    public Product get(@PathVariable Integer id) { return productService.findById(id);}

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping
    public Product createProduct(@RequestBody Product product) { return productService.createProduct(product);}

    @GetMapping({"id"})
    public Product updateProduct(@PathVariable Integer id,
                                 @RequestBody Product form){
        return productService.updateProduct(id, form);
    }

    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping({"id"})
    public void deleteProduct(@PathVariable Integer id){productService.deleteProduct(id);}




}
