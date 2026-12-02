package com.drstock.product.interfaces;

import com.drstock.product.application.ProductService;
import com.drstock.product.domain.Product;
import com.drstock.product.domain.ProductDetails;
import com.drstock.product.domain.StockLevel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catálogo. Eliminar está restringido a ADMIN en {@code SecurityConfig}. */
@RestController
@RequestMapping("/api/products")
class ProductController {

    private final ProductService productService;

    ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    List<ProductResponse> list() {
        return productService.list().stream().map(ProductResponse::from).toList();
    }

    @GetMapping("/{id}")
    ProductResponse get(@PathVariable Integer id) {
        return ProductResponse.from(productService.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ProductResponse create(@Valid @RequestBody ProductRequest request) {
        return ProductResponse.from(productService.create(request.toDetails()));
    }

    @PutMapping("/{id}")
    ProductResponse update(@PathVariable Integer id, @Valid @RequestBody ProductRequest request) {
        return ProductResponse.from(productService.update(id, request.toDetails()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Integer id) {
        productService.delete(id);
    }

    record ProductRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = Product.MAX_NAME_LENGTH) String name,
            @Size(max = Product.MAX_TEXT_LENGTH) String description,
            @NotNull(message = "El precio es obligatorio") @Min(value = 0, message = "El precio no puede ser negativo")
            @Max(Product.MAX_PRICE) Integer price,
            @NotNull(message = "El stock es obligatorio") @Min(value = 0, message = "El stock no puede ser negativo")
            @Max(Product.MAX_STOCK) Integer stock,
            @NotNull(message = "El stock mínimo es obligatorio")
            @Min(value = 0, message = "El stock mínimo no puede ser negativo") @Max(Product.MAX_STOCK) Integer minStock,
            @Size(max = Product.MAX_TEXT_LENGTH) String category,
            @Size(max = Product.MAX_TEXT_LENGTH) String provider
    ) {
        ProductDetails toDetails() {
            return new ProductDetails(name, description, price, stock, minStock, category, provider);
        }
    }

    record ProductResponse(Integer id, String name, String description, int price, int stock, int minStock,
                           StockLevel stockLevel, String category, String provider) {
        static ProductResponse from(Product product) {
            return new ProductResponse(product.id(), product.name(), product.description(), product.price(),
                    product.stock(), product.minStock(), product.stockLevel(), product.category(),
                    product.provider());
        }
    }
}
