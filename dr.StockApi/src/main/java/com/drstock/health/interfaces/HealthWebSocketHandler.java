package com.drstock.health.interfaces;

import com.drstock.health.application.HealthService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Publica el estado del servicio por WebSocket.
 *
 * <p>El cliente considera "en línea" mientras la conexión esté viva y reciba latidos. No hace falta
 * un mensaje de "caído": un servicio apagado no puede enviarlo, y es la ausencia de señal lo que lo
 * delata.
 */
@Component
class HealthWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(HealthWebSocketHandler.class);

    static final long HEARTBEAT_MILLIS = 25_000;

    /** Concurrente porque el latido corre en otro hilo. */
    private final Set<WebSocketSession> sessions = ConcurrentHashMap.newKeySet();

    private final HealthService healthService;
    private final ObjectMapper objectMapper;

    HealthWebSocketHandler(HealthService healthService, ObjectMapper objectMapper) {
        this.healthService = healthService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.add(session);
        send(session, currentPayload());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        sessions.remove(session);
    }

    /** Latido: distingue una conexión viva de una que quedó abierta pero muerta detrás de un proxy. */
    @Scheduled(fixedRate = HEARTBEAT_MILLIS)
    void heartbeat() {
        sessions.removeIf(session -> !session.isOpen());
        if (sessions.isEmpty()) {
            return;
        }
        // Una sola consulta por latido, no una por sesión.
        TextMessage payload = currentPayload();
        sessions.forEach(session -> send(session, payload));
    }

    int activeSessions() {
        return sessions.size();
    }

    private TextMessage currentPayload() {
        try {
            return new TextMessage(objectMapper.writeValueAsString(healthService.current()));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar el estado del servicio", e);
        }
    }

    private void send(WebSocketSession session, TextMessage payload) {
        if (!session.isOpen()) {
            return;
        }
        try {
            // WebSocketSession no admite escrituras concurrentes y el latido puede coincidir
            // con la respuesta a una conexión nueva.
            synchronized (session) {
                session.sendMessage(payload);
            }
        } catch (IOException e) {
            log.debug("No se pudo enviar el estado por WebSocket; se descarta la sesión", e);
            sessions.remove(session);
        }
    }
}
