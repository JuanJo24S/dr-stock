package com.drstock.account.interfaces;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** Contratos HTTP de la administración de usuarios. */
final class UserDtos {

    private UserDtos() {
    }

    record CreateUserRequest(
            @NotBlank(message = "El nombre de usuario es obligatorio") @Size(min = 3, max = 50) String username,
            @NotNull(message = "Elige un rol") Role role,
            @NotBlank(message = "La contraseña es obligatoria") @Size(max = 200) String password
    ) {
        @Override
        public String toString() {
            return "CreateUserRequest[username=" + username + ", role=" + role + ", password=****]";
        }
    }

    record UpdateUserRequest(
            @NotBlank(message = "El nombre de usuario es obligatorio") @Size(min = 3, max = 50) String username,
            @NotNull(message = "Elige un rol") Role role
    ) {
    }

    record ResetPasswordRequest(
            @NotBlank(message = "La contraseña es obligatoria") @Size(max = 200) String password
    ) {
        @Override
        public String toString() {
            return "ResetPasswordRequest[****]";
        }
    }

    record UserResponse(Integer id, String username, Role role, Instant createdAt, boolean mustChangePassword) {
        static UserResponse from(Account account) {
            return new UserResponse(account.id(), account.username(), account.role(), account.createdAt(),
                    account.mustChangePassword());
        }
    }
}
