package com.drstock.account.interfaces;

import com.drstock.account.application.Session;
import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** Contratos HTTP de la sesión. */
final class AuthDtos {

    private AuthDtos() {
    }

    record LoginRequest(
            @NotBlank(message = "Escribe tu usuario") @Size(max = 50) String username,
            @NotBlank(message = "Escribe tu contraseña") @Size(max = 200) String password
    ) {
        @Override
        public String toString() {
            return "LoginRequest[username=" + username + ", password=****]";
        }
    }

    record ChangePasswordRequest(
            @NotBlank(message = "Escribe tu contraseña actual") @Size(max = 200) String currentPassword,
            @NotBlank(message = "Escribe la nueva contraseña") @Size(max = 200) String newPassword
    ) {
        @Override
        public String toString() {
            return "ChangePasswordRequest[****]";
        }
    }

    record CurrentUserResponse(Integer id, String username, Role role, boolean mustChangePassword) {
        static CurrentUserResponse from(Account account) {
            return new CurrentUserResponse(account.id(), account.username(), account.role(),
                    account.mustChangePassword());
        }
    }

    record SessionResponse(String token, Instant expiresAt, CurrentUserResponse user) {
        static SessionResponse from(Session session) {
            return new SessionResponse(session.token().value(), session.token().expiresAt(),
                    CurrentUserResponse.from(session.account()));
        }
    }
}
