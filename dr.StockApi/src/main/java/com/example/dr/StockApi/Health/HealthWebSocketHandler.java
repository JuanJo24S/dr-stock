package com.example.dr.StockApi.Health;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Publica el estado del servicio por WebSocket.
 *
 * El cliente considera "online" mientras la conexión esté viva y reciba
 * latidos; si la conexión se cae o deja de llegar, pasa a "offline". No hace
 * falta un mensaje de "caído": el servicio que se apagó no puede enviarlo, y
 * es justamente la ausencia de señal lo que lo delata.
 */
@Component
public class HealthWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(HealthWebSocketHandler.class);

    /** Sesiones abiertas. Se usa un Set concurrente porque el latido corre en otro hilo. */
    private final Set<WebSocketSession> sessions = ConcurrentHashMap.newKeySet();

    private final DatabaseHealth databaseHealth;
    private final ServiceUptime serviceUptime;

    public HealthWebSocketHandler(DatabaseHealth databaseHealth, ServiceUptime serviceUptime) {
        this.databaseHealth = databaseHealth;
        this.serviceUptime = serviceUptime;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.add(session);
        send(session, databaseHealth.status());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        sessions.remove(session);
    }

    /**
     * Latido periódico. Permite al cliente distinguir una conexión viva de una
     * que quedó abierta pero muerta, algo habitual detrás de proxies.
     */
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        sessions.removeIf(session -> !session.isOpen());
        if (sessions.isEmpty()) { return; }

        // Se consulta una sola vez por latido, no una vez por sesión.
        String database = databaseHealth.status();
        sessions.forEach(session -> send(session, database));
    }

    private void send(WebSocketSession session, String database) {
        if (!session.isOpen()) { return; }

        try {
            String payload = String.format(
                    "{\"status\":\"online\",\"database\":\"%s\",\"uptimeMs\":%d,\"timestamp\":\"%s\"}",
                    database, serviceUptime.millis(), Instant.now());
            // synchronized: WebSocketSession no admite escrituras concurrentes y
            // el latido puede coincidir con la respuesta a una conexión nueva.
            synchronized (session) {
                session.sendMessage(new TextMessage(payload));
            }
        } catch (IOException e) {
            log.debug("No se pudo enviar el estado por WebSocket, se descarta la sesion", e);
            sessions.remove(session);
        }
    }

    /** Expuesto para las pruebas y para diagnóstico. */
    public int activeSessions() {
        return sessions.size();
    }
}
