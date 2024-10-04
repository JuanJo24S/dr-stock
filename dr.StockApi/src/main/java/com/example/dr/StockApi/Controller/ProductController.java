package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Service.ProductService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/product")
@RestController
public class ProductController {

    private ProductService productService;

    @GetMapping
    public Iterable<Product>list(){
        return productService.findAll();

    }

    @GetMapping({"id"})
    public Product get(@PathVariable Integer id) { return productService.findById(id);}

    @PostMapping("/create")
    public ResponseEntity<Product> createProduct(@RequestBody Product form) {
        System.out.println("Producto recibido: " + form.getName());
        Product createdProduct = productService.createProduct(form);
        if (createdProduct == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(createdProduct);
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Integer id, @RequestBody Product form) {
        Product updatedProduct = productService.updateProduct(id, form);
        System.out.println("Producto recibido: " + form.getId());

        if (updatedProduct == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(null);
        }

        return ResponseEntity.ok(updatedProduct);
    }



    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping({"id"})
    public void deleteProduct(@PathVariable Integer id){productService.deleteProduct(id);}




}
