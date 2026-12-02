package com.drstock.health.infrastructure;

import com.drstock.support.MutableClock;
import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class JdbcDatabaseProbeTest {

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final DataSource dataSource = mock(DataSource.class);
    private final JdbcDatabaseProbe probe = new JdbcDatabaseProbe(dataSource, clock);

    @Test
    void reachableWhenTheConnectionIsValid() throws SQLException {
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(JdbcDatabaseProbe.VALIDATION_TIMEOUT_SECONDS)).thenReturn(true);

        assertThat(probe.isReachable()).isTrue();
        verify(connection).close();
    }

    @Test
    void unreachableWhenNoConnectionCanBeObtained() throws SQLException {
        when(dataSource.getConnection()).thenThrow(new SQLException("connection refused"));

        assertThat(probe.isReachable()).isFalse();
    }

    @Test
    void reusesTheLastResultUntilItExpires() throws SQLException {
        when(dataSource.getConnection()).thenThrow(new SQLException("connection refused"));

        probe.isReachable();
        clock.advance(JdbcDatabaseProbe.CACHE_TTL.minusSeconds(1));
        probe.isReachable();
        verify(dataSource, times(1)).getConnection();

        clock.advance(JdbcDatabaseProbe.CACHE_TTL);
        probe.isReachable();
        verify(dataSource, times(2)).getConnection();
    }
}
