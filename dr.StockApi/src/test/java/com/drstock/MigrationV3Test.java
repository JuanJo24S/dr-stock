package com.drstock;

import com.drstock.support.PostgresTestcontainer;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * V3 corre sobre la base de producción, que trae datos escritos por la versión anterior sin
 * restricciones. Esta prueba siembra ese tipo de datos en una base en V2 y verifica que la
 * migración los corrige sin perder nada.
 */
@Testcontainers
class MigrationV3Test {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>(PostgresTestcontainer.IMAGE);

    @Test
    void upgradesLegacyDataWithoutLosingIt() throws SQLException {
        migrateTo("2");
        try (Connection connection = connect(); Statement sql = connection.createStatement()) {
            sql.execute("""
                    INSERT INTO account (user_name, role, password, created_at) VALUES
                        ('Pepe', 'User', 'hash-1', '2025-01-01 10:00:00'),
                        ('pepe', NULL, 'hash-2', NULL),
                        ('Jefa', 'admin', 'hash-3', now())
                    """);
            sql.execute("INSERT INTO product (name, price, stock_amount) VALUES (NULL, -5, NULL)");
            sql.execute("""
                    INSERT INTO invoice (product_name, cant, price, total, invoice_date) VALUES
                        ('Mouse', 2, 60000, 120000, '2025-03-01 12:00:00'),
                        ('Teclado', NULL, 1000, NULL, NULL)
                    """);
            sql.execute("UPDATE business SET phone = NULL");
        }

        migrateTo("latest");

        try (Connection connection = connect(); Statement sql = connection.createStatement()) {
            assertThat(rows(sql, "SELECT user_name || ':' || role || ':' || must_change_password FROM account ORDER BY id"))
                    .containsExactly("admin:ADMIN:true", "Pepe:USER:false", "pepe-3:USER:false", "Jefa:ADMIN:false");

            assertThat(rows(sql, "SELECT name || ':' || price || ':' || stock_amount || ':' || min_stock "
                    + "FROM product WHERE price = 0"))
                    .singleElement().asString().matches("Producto \\d+:0:0:40");

            assertThat(rows(sql, "SELECT s.seller_username || ':' || l.product_name || ':' || l.quantity || ':' "
                    + "|| l.subtotal || ':' || s.total FROM sale s JOIN sale_line l ON l.sale_id = s.id ORDER BY s.id"))
                    .containsExactly("histórico:Mouse:2:120000:120000", "histórico:Teclado:1:1000:1000");

            assertThat(rows(sql, "SELECT phone FROM business")).containsExactly("Por definir");

            // Las restricciones nuevas quedan activas.
            assertThatThrownBy(() -> sql.execute(
                    "INSERT INTO account (user_name, role, password, created_at) VALUES ('ADMIN', 'USER', 'x', now())"))
                    .hasMessageContaining("account_user_name_lower_key");
            assertThatThrownBy(() -> sql.execute("UPDATE product SET stock_amount = -1"))
                    .hasMessageContaining("product_stock_check");
            assertThatThrownBy(() -> sql.execute(
                    "INSERT INTO business (id, business_name, address, phone, city, state) "
                            + "VALUES (2, 'Otro', 'x', 'x', 'x', 'x')"))
                    .hasMessageContaining("business_singleton_check");
        }
    }

    private static void migrateTo(String target) {
        Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .locations("classpath:db/migration")
                .target(target)
                .load()
                .migrate();
    }

    private static Connection connect() throws SQLException {
        return DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private static List<String> rows(Statement sql, String query) throws SQLException {
        List<String> values = new ArrayList<>();
        try (ResultSet result = sql.executeQuery(query)) {
            while (result.next()) {
                values.add(result.getString(1));
            }
        }
        return values;
    }
}
