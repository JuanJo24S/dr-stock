package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.ProductBatchItem;
import com.example.dr.StockApi.Controller.dto.ProductRequest;
import com.example.dr.StockApi.Controller.dto.ProductResponse;
import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Service.ProductService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.StreamSupport;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/product")
@RestController
public class ProductController {

    private ProductService productService;

    @GetMapping
    public List<ProductResponse> list(){
        return StreamSupport.stream(productService.findAll().spliterator(), false)
                .map(ProductResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Integer id) {
        return ProductResponse.from(productService.findById(id));
    }

    @PostMapping("/create")
    public ResponseEntity<ProductResponse> createProduct(@RequestBody ProductRequest form) {
        Product createdProduct = productService.createProduct(form.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED).body(ProductResponse.from(createdProduct));
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<ProductResponse> updateProduct(@PathVariable Integer id, @RequestBody ProductRequest form) {
        Product updatedProduct = productService.updateProduct(id, form.toEntity());
        return ResponseEntity.ok(ProductResponse.from(updatedProduct));
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Integer id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/update-batch")
    public ResponseEntity<Void> updateProductsBatch(@RequestBody List<ProductBatchItem> products) {
        productService.updateProductsBatch(products);
        return ResponseEntity.ok().build();
    }

}
