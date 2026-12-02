package com.drstock.business.infrastructure;

import com.drstock.business.application.BusinessService;
import com.drstock.business.domain.BusinessRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class BusinessConfig {

    @Bean
    BusinessService businessService(BusinessRepository repository) {
        return new BusinessService(repository);
    }
}
