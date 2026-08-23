package com.example.dr.StockApi.Health;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DatabaseHealthTest {

    @Mock
    private DataSource dataSource;

    @Mock
    private Connection connection;

    @Test
    void reportsConnectedWhenTheConnectionIsValid() throws SQLException {
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(anyInt())).thenReturn(true);

        assertTrue(new DatabaseHealth(dataSource).isReachable());
        assertEquals("connected", new DatabaseHealth(dataSource).status());
    }

    @Test
    void reportsUnavailableWhenTheConnectionIsNotValid() throws SQLException {
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(anyInt())).thenReturn(false);

        assertEquals("unavailable", new DatabaseHealth(dataSource).status());
    }

    /** El caso de la base eliminada o inalcanzable: no debe propagar la excepción. */
    @Test
    void reportsUnavailableWhenTheConnectionFails() throws SQLException {
        when(dataSource.getConnection()).thenThrow(new SQLException("database does not exist"));

        assertEquals("unavailable", new DatabaseHealth(dataSource).status());
    }

    /**
     * Sin caché, el latido del WebSocket y cada consulta al endpoint pagarían
     * por separado la espera completa cuando la base no responde.
     */
    @Test
    void reusesTheResultWithinTheCacheWindow() throws SQLException {
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(anyInt())).thenReturn(true);

        DatabaseHealth databaseHealth = new DatabaseHealth(dataSource);
        databaseHealth.isReachable();
        databaseHealth.isReachable();
        databaseHealth.status();

        verify(dataSource, times(1)).getConnection();
    }

    @Test
    void alwaysReleasesTheConnection() throws SQLException {
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(anyInt())).thenReturn(true);

        new DatabaseHealth(dataSource).isReachable();

        verify(connection).close();
    }
}
