package com.drstock.health.application;

import java.time.Clock;

/** Arma el estado que se publica por REST y por WebSocket. */
public class HealthService {

    static final String ONLINE = "online";
    static final String DATABASE_CONNECTED = "connected";
    static final String DATABASE_UNAVAILABLE = "unavailable";

    private final DatabaseProbe databaseProbe;
    private final ProcessUptime uptime;
    private final Clock clock;

    public HealthService(DatabaseProbe databaseProbe, ProcessUptime uptime, Clock clock) {
        this.databaseProbe = databaseProbe;
        this.uptime = uptime;
        this.clock = clock;
    }

    public HealthStatus current() {
        String database = databaseProbe.isReachable() ? DATABASE_CONNECTED : DATABASE_UNAVAILABLE;
        return new HealthStatus(ONLINE, database, uptime.millis(), clock.instant());
    }
}
