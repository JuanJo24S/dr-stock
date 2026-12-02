package com.drstock.health.interfaces;

import com.drstock.health.application.HealthService;
import com.drstock.support.MutableClock;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class HealthWebSocketHandlerTest {

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
    private final HealthWebSocketHandler handler =
            new HealthWebSocketHandler(new HealthService(() -> true, () -> 500L, clock), objectMapper);

    private static WebSocketSession openSession() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.isOpen()).thenReturn(true);
        return session;
    }

    @Test
    void sendsTheCurrentStatusAsSoonAsAClientConnects() throws Exception {
        WebSocketSession session = openSession();

        handler.afterConnectionEstablished(session);

        ArgumentCaptor<TextMessage> message = ArgumentCaptor.forClass(TextMessage.class);
        verify(session).sendMessage(message.capture());
        var payload = objectMapper.readTree(message.getValue().getPayload());
        assertThat(payload.get("status").asText()).isEqualTo("online");
        assertThat(payload.get("database").asText()).isEqualTo("connected");
        assertThat(payload.get("uptimeMs").asLong()).isEqualTo(500L);
        assertThat(payload.has("timestamp")).isTrue();
        assertThat(handler.activeSessions()).isEqualTo(1);
    }

    @Test
    void heartbeatReachesOpenSessionsAndDropsClosedOnes() throws Exception {
        WebSocketSession open = openSession();
        WebSocketSession closed = openSession();
        handler.afterConnectionEstablished(open);
        handler.afterConnectionEstablished(closed);
        when(closed.isOpen()).thenReturn(false);

        handler.heartbeat();

        verify(open, times(2)).sendMessage(any());
        verify(closed, times(1)).sendMessage(any());
        assertThat(handler.activeSessions()).isEqualTo(1);
    }

    @Test
    void aSessionThatFailsToReceiveIsDiscarded() throws Exception {
        WebSocketSession broken = openSession();
        doThrow(new IOException("broken pipe")).when(broken).sendMessage(any());

        handler.afterConnectionEstablished(broken);

        assertThat(handler.activeSessions()).isZero();
    }

    @Test
    void closedConnectionsAreForgotten() throws Exception {
        WebSocketSession session = openSession();
        handler.afterConnectionEstablished(session);

        handler.afterConnectionClosed(session, CloseStatus.NORMAL);
        handler.heartbeat();

        verify(session, times(1)).sendMessage(any());
        assertThat(handler.activeSessions()).isZero();
    }

    @Test
    void heartbeatDoesNothingWithoutClients() {
        HealthService service = mock(HealthService.class);
        HealthWebSocketHandler idle = new HealthWebSocketHandler(service, objectMapper);

        idle.heartbeat();

        verify(service, never()).current();
    }
}
