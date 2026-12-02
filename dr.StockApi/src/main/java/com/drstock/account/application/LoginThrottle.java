package com.drstock.account.application;

import com.drstock.shared.domain.RateLimitExceededException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Frena la adivinación de contraseñas por fuerza bruta.
 *
 * <p>Cuenta los intentos fallidos en una ventana deslizante con dos llaves: usuario + IP (frena
 * a quien prueba contraseñas contra una cuenta) e IP sola, con un margen mayor (frena a quien
 * recorre muchas cuentas desde el mismo origen). Vive en memoria: con varias instancias de la
 * API cada una lleva su propia cuenta, lo que basta para el despliegue actual de una sola instancia.
 */
public class LoginThrottle {

    /** Una IP puede fallar con varias cuentas (por ejemplo, una oficina con NAT) antes de bloquearse. */
    private static final int IP_MULTIPLIER = 4;

    private final Clock clock;
    private final int maxAttempts;
    private final Duration window;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginThrottle(Clock clock, int maxAttempts, Duration window) {
        this.clock = clock;
        this.maxAttempts = maxAttempts;
        this.window = window;
    }

    /** Lanza {@link RateLimitExceededException} si el origen ya agotó sus intentos. */
    public void checkAllowed(String username, String clientIp) {
        Instant now = clock.instant();
        Duration accountWait = waitTime(accountKey(username, clientIp), maxAttempts, now);
        Duration ipWait = waitTime(ipKey(clientIp), maxAttempts * IP_MULTIPLIER, now);
        Duration wait = accountWait.compareTo(ipWait) >= 0 ? accountWait : ipWait;
        if (!wait.isZero()) {
            long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
            throw new RateLimitExceededException(
                    "Demasiados intentos fallidos. Espera " + minutes + (minutes == 1 ? " minuto" : " minutos")
                            + " antes de volver a intentarlo.", wait);
        }
    }

    public void recordFailure(String username, String clientIp) {
        Instant now = clock.instant();
        register(accountKey(username, clientIp), now);
        register(ipKey(clientIp), now);
    }

    /** Un ingreso correcto borra el historial de esa cuenta desde ese origen. */
    public void recordSuccess(String username, String clientIp) {
        failures.remove(accountKey(username, clientIp));
    }

    private Duration waitTime(String key, int limit, Instant now) {
        Deque<Instant> attempts = failures.get(key);
        if (attempts == null) {
            return Duration.ZERO;
        }
        synchronized (attempts) {
            prune(attempts, now);
            if (attempts.size() < limit) {
                return Duration.ZERO;
            }
            Instant oldest = attempts.peekFirst();
            return Duration.between(now, oldest.plus(window));
        }
    }

    private void register(String key, Instant now) {
        Deque<Instant> attempts = failures.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (attempts) {
            prune(attempts, now);
            attempts.addLast(now);
        }
    }

    private void prune(Deque<Instant> attempts, Instant now) {
        Instant limit = now.minus(window);
        while (!attempts.isEmpty() && !attempts.peekFirst().isAfter(limit)) {
            attempts.removeFirst();
        }
    }

    private static String accountKey(String username, String clientIp) {
        String user = username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
        return "account:" + user + "|" + clientIp;
    }

    private static String ipKey(String clientIp) {
        return "ip:" + clientIp;
    }
}
