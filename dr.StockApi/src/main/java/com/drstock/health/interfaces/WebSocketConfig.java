package com.drstock.health.interfaces;

import com.drstock.shared.config.AppProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@EnableScheduling
class WebSocketConfig implements WebSocketConfigurer {

    private final HealthWebSocketHandler healthHandler;
    private final AppProperties properties;

    WebSocketConfig(HealthWebSocketHandler healthHandler, AppProperties properties) {
        this.healthHandler = healthHandler;
        this.properties = properties;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Mismos orígenes que la API REST, para no abrir el socket a cualquiera.
        registry.addHandler(healthHandler, "/ws/health")
                .setAllowedOrigins(properties.security().cors().allowedOrigins().toArray(String[]::new));
    }
}
