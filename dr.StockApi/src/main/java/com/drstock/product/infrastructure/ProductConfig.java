package com.drstock.product.infrastructure;

import com.drstock.product.application.ProductService;
import com.drstock.product.domain.ProductRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ProductConfig {

    @Bean
    ProductService productService(ProductRepository products) {
        return new ProductService(products);
    }
}
