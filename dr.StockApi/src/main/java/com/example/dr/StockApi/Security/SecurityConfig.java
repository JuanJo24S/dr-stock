package com.example.dr.StockApi.Security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity

public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf().disable() // Desactivar CSRF si usas tokens como JWT
                .authorizeHttpRequests()
                .requestMatchers("/api/**").permitAll() // Permitir acceso a los endpoints de la API
                .anyRequest().authenticated() // Cualquier otra solicitud requiere autenticación
                .and()
                .httpBasic().disable() // Desactivar autenticación básica
                .formLogin().disable(); // Desactivar el formulario de login por defecto

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}