package com.drstock.account.application;

import com.drstock.account.domain.Account;

import java.time.Instant;

/** Puerto que emite el token de sesión de una cuenta. */
public interface TokenIssuer {

    AccessToken issue(Account account);

    record AccessToken(String value, Instant expiresAt) {
        @Override
        public String toString() {
            return "AccessToken[value=****, expiresAt=" + expiresAt + "]";
        }
    }
}
