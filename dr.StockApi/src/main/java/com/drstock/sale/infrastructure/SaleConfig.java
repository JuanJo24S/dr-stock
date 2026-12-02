package com.drstock.sale.infrastructure;

import com.drstock.product.domain.ProductRepository;
import com.drstock.sale.application.SaleService;
import com.drstock.sale.domain.SaleRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
class SaleConfig {

    @Bean
    SaleService saleService(SaleRepository sales, ProductRepository products, Clock clock) {
        return new SaleService(sales, products, clock);
    }
}
