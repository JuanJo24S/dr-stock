package com.drstock.shared.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ClockConfig {

    /** Reloj inyectable: las reglas que dependen del tiempo se prueban sin esperar. */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
