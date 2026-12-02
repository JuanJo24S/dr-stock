package com.drstock;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

// Sin el usuario en memoria que Spring crea por defecto: la autenticación es solo por JWT.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@ConfigurationPropertiesScan
public class DrStockApplication {

    public static void main(String[] args) {
        SpringApplication.run(DrStockApplication.class, args);
    }
}
