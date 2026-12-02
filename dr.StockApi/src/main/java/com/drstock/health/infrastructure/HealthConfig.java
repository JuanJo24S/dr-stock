package com.drstock.health.infrastructure;

import com.drstock.health.application.DatabaseProbe;
import com.drstock.health.application.HealthService;
import com.drstock.health.application.ProcessUptime;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.time.Clock;

@Configuration
class HealthConfig {

    @Bean
    DatabaseProbe databaseProbe(DataSource dataSource, Clock clock) {
        return new JdbcDatabaseProbe(dataSource, clock);
    }

    @Bean
    ProcessUptime processUptime() {
        return new JvmUptime();
    }

    @Bean
    HealthService healthService(DatabaseProbe databaseProbe, ProcessUptime processUptime, Clock clock) {
        return new HealthService(databaseProbe, processUptime, clock);
    }
}
