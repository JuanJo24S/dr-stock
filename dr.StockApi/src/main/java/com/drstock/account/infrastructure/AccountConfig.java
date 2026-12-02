package com.drstock.account.infrastructure;

import com.drstock.account.application.AccountService;
import com.drstock.account.application.AuthService;
import com.drstock.account.application.LoginThrottle;
import com.drstock.account.application.PasswordHasher;
import com.drstock.account.application.TokenIssuer;
import com.drstock.account.domain.AccountRepository;
import com.drstock.shared.config.AppProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/** Arma los casos de uso de cuentas con sus adaptadores: la capa de aplicación no depende de Spring. */
@Configuration
class AccountConfig {

    @Bean
    LoginThrottle loginThrottle(Clock clock, AppProperties properties) {
        AppProperties.LoginThrottle config = properties.security().loginThrottle();
        return new LoginThrottle(clock, config.maxAttempts(), config.window());
    }

    @Bean
    AuthService authService(AccountRepository accounts, PasswordHasher passwordHasher, TokenIssuer tokenIssuer,
                            LoginThrottle loginThrottle) {
        return new AuthService(accounts, passwordHasher, tokenIssuer, loginThrottle);
    }

    @Bean
    AccountService accountService(AccountRepository accounts, PasswordHasher passwordHasher, Clock clock) {
        return new AccountService(accounts, passwordHasher, clock);
    }
}
