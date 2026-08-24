package com.example.dr.StockApi.Health;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.security.Principal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class HealthWebSocketHandlerTest {

    private HealthWebSocketHandler handler;
    private DatabaseHealth databaseHealth;
    private ServiceUptime serviceUptime;

    @BeforeEach
    void setUp() {
        databaseHealth = Mockito.mock(DatabaseHealth.class);
        Mockito.when(databaseHealth.status()).thenReturn("connected");
        serviceUptime = Mockito.mock(ServiceUptime.class);
        Mockito.when(serviceUptime.millis()).thenReturn(120_000L);
        handler = new HealthWebSocketHandler(databaseHealth, serviceUptime);
    }

    @Test
    void announcesOnlineStatusWhenSessionConnects() {
        FakeSession session = new FakeSession();

        handler.afterConnectionEstablished(session);

        assertEquals(1, session.sent.size());
        assertTrue(session.sent.get(0).contains("\"status\":\"online\""));
        assertTrue(session.sent.get(0).contains("\"database\":\"connected\""));
        assertTrue(session.sent.get(0).contains("\"uptimeMs\":120000"));
        assertEquals(1, handler.activeSessions());
    }

    @Test
    void heartbeatKeepsNotifyingOpenSessions() {
        FakeSession session = new FakeSession();
        handler.afterConnectionEstablished(session);

        handler.heartbeat();

        assertEquals(2, session.sent.size());
    }

    @Test
    void heartbeatDropsSessionsThatAreNoLongerOpen() {
        FakeSession session = new FakeSession();
        handler.afterConnectionEstablished(session);
        session.open = false;

        handler.heartbeat();

        assertEquals(0, handler.activeSessions());
    }

    /** El estado de la base viaja en cada latido: puede cambiar con el socket abierto. */
    @Test
    void heartbeatReportsTheCurrentDatabaseStatus() {
        FakeSession session = new FakeSession();
        handler.afterConnectionEstablished(session);
        Mockito.when(databaseHealth.status()).thenReturn("unavailable");

        handler.heartbeat();

        assertTrue(session.sent.get(1).contains("\"database\":\"unavailable\""));
    }

    @Test
    void forgetsSessionOnClose() {
        FakeSession session = new FakeSession();
        handler.afterConnectionEstablished(session);

        handler.afterConnectionClosed(session, CloseStatus.NORMAL);

        assertEquals(0, handler.activeSessions());
    }

    @Test
    void forgetsSessionOnTransportError() {
        FakeSession session = new FakeSession();
        handler.afterConnectionEstablished(session);

        handler.handleTransportError(session, new IOException("conexion perdida"));

        assertEquals(0, handler.activeSessions());
    }

    /** Sesión mínima en memoria: solo registra lo que se le envía. */
    private static class FakeSession implements WebSocketSession {

        private final List<String> sent = new ArrayList<>();
        private boolean open = true;

        @Override
        public void sendMessage(WebSocketMessage<?> message) {
            sent.add(((TextMessage) message).getPayload());
        }

        @Override
        public boolean isOpen() { return open; }

        @Override
        public void close() { open = false; }

        @Override
        public void close(CloseStatus status) { open = false; }

        @Override public String getId() { return "fake-session"; }
        @Override public URI getUri() { return URI.create("ws://localhost/ws/health"); }
        @Override public org.springframework.http.HttpHeaders getHandshakeHeaders() { return new org.springframework.http.HttpHeaders(); }
        @Override public Map<String, Object> getAttributes() { return Collections.emptyMap(); }
        @Override public Principal getPrincipal() { return null; }
        @Override public InetSocketAddress getLocalAddress() { return null; }
        @Override public InetSocketAddress getRemoteAddress() { return null; }
        @Override public String getAcceptedProtocol() { return null; }
        @Override public void setTextMessageSizeLimit(int messageSizeLimit) { }
        @Override public int getTextMessageSizeLimit() { return 0; }
        @Override public void setBinaryMessageSizeLimit(int messageSizeLimit) { }
        @Override public int getBinaryMessageSizeLimit() { return 0; }
        @Override public List<org.springframework.web.socket.WebSocketExtension> getExtensions() { return Collections.emptyList(); }
    }
}
