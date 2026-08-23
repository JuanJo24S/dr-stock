package com.example.dr.StockApi.Health;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.List;

@Configuration
@EnableWebSocket
@EnableScheduling
public class WebSocketConfig implements WebSocketConfigurer {

    private final HealthWebSocketHandler healthHandler;

    /** Mismos orígenes que la API REST, para no abrir el socket a cualquiera. */
    private final List<String> allowedOrigins;

    public WebSocketConfig(
            HealthWebSocketHandler healthHandler,
            @Value("${cors.allowed-origins}") List<String> allowedOrigins
    ) {
        this.healthHandler = healthHandler;
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(healthHandler, "/ws/health")
                .setAllowedOrigins(allowedOrigins.toArray(String[]::new));
    }
}
